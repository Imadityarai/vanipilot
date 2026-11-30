"use client";

import { useEffect, useRef, useState } from "react";
import { approval, interpret, isStop, mergeTransferFollowUp, resolveChoice } from "../lib/intent.mjs";
import { isGreeting, matchQuestion, recordAnswer } from "../lib/similarity.mjs";
import { containsCredential } from "../lib/model-contract.mjs";
import { replyLocale } from "../lib/language.mjs";
import { observe, planRoute } from "../lib/screens.mjs";
import { currency, pendingBillSummary, sampleState } from "../lib/scenario.mjs";
import {
  applyTransaction, approvalStep, caption, collectDue, notice, readDemo,
  reminderCaption, saveDemo, storageKey, tapDemoCode, taskSummary, welcome,
} from "../lib/session.mjs";
import { recordUtterance, speechDecoder } from "./automatic-speech.js";
import { pendingBillsReply, savedRemindersReply } from "./task-replies.js";

const initial = () => ({
  data: sampleState(), view: "home", phase: "idle", transaction: null, ambiguity: null,
  message: welcome, transcript: "", source: null, diagnostic: null, route: [], highlight: null,
  step: 0, listening: false, finishing: false, micStatus: "", interim: "", language: "en-IN", replyLanguage: "en-IN", offline: false, connected: true,
  sound: true, alerts: [], persisted: true,
  assistant: { mode: "checking" },
});
const wait = (duration) => new Promise((resolve) => setTimeout(resolve, duration));
const busy = (phase) => ["thinking", "acting", "clarify", "confirm", "keypad", "manual", "reminderReview"].includes(phase);
const modelStatus = caption("Waiting for the language model…", "भाषा मॉडल का जवाब आ रहा है…", "Model ka jawab aa raha hai…");
const spaceExport = process.env.NEXT_PUBLIC_VANIPILOT_SPACE_EXPORT === "1";
const modelError = { access: "modelLocked", busy: "modelBusy", credential: "credential" };
const micError = (message) => caption(message, message, "");
const newId = () => globalThis.crypto.randomUUID?.() ?? `demo-${Date.now()}-${Math.random()}`;
const recordViews = ["pending-bills", "paid-bills", "reminders", "active-mandates", "issued", "confirmed-tickets", "whatsapp"];

function clarification(result, locale) {
  const choices = result.choices.map(({ label, detail }, index) =>
    `${index + 1}: ${label}${detail ? ` (${detail})` : ""}`).join(". ");
  const prompt = result.field === "billId" && result.unmatched
    ? [
      `I couldn’t find “${result.unmatched}” as a bill provider. Similar unpaid bills: ${choices}. Did you mean one?`,
      `“${result.unmatched}” नाम का बिल प्रदाता नहीं मिला। मिलते-जुलते बकाया बिल: ${choices}। क्या इनमें से कोई सही है?`,
    ]
    : ({
    mandateId: ["I found multiple matching AutoPays. Which one should I stop?", "एक से ज़्यादा ऑटोपे मिले। किसे बंद करना है?"],
    billId: ["I found multiple unpaid bills. Which bill do you mean?", "कई बकाया बिल मिले। कौन-सा बिल चाहिए?"],
    documentId: ["I found multiple sample documents. Which document should I use?", "कई नमूना दस्तावेज़ मिले। कौन-सा इस्तेमाल करूँ?"],
    contactId: ["Who should receive this? Choose a sample contact.", "यह किसे भेजूँ? नमूना संपर्क चुनिए।"],
    ticketId: ["I found multiple confirmed tickets. Which one should I cancel?", "कई कन्फर्म टिकट मिले। कौन-सा रद्द करना है?"],
  }[result.field] ?? ["I found more than one match. Which option did you mean?", "एक से ज़्यादा विकल्प मिले। आपका मतलब किससे है?"]);
  const spoken = result.field === "billId" && result.unmatched
    ? (locale === "hi-IN" ? prompt[1] : prompt[0])
    : `${locale === "hi-IN" ? prompt[1] : prompt[0]} ${choices}`;
  return { ...caption(spoken, spoken, ""), spoken, locale };
}

function speak(message, language, enabled) {
  if (!enabled || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const hindiVoice = voices.find(({ lang }) => /^hi(?:-|$)/i.test(lang));
  const useHindi = language === "hi-IN" && (hindiVoice || voices.length === 0);
  const speech = message.spoken ?? (useHindi ? message.hi : message.en);
  const utterance = new SpeechSynthesisUtterance(message.readout ? `${speech} ${message.readout}` : speech);
  utterance.lang = message.locale ?? (useHindi ? "hi-IN" : "en-IN");
  const voice = voices.find(({ lang }) => lang.toLowerCase() === utterance.lang.toLowerCase())
    ?? voices.find(({ lang }) => lang.split("-")[0] === utterance.lang.split("-")[0]);
  if (voice) utterance.voice = voice;
  utterance.rate = 0.85;
  synth.cancel();
  synth.speak(utterance);
}

export function usePilot() {
  const [ui, setUi] = useState(initial);
  const current = useRef(ui);
  const microphone = useRef(null);
  const decoder = useRef(null);
  const revision = useRef(0);
  const assistantRequest = useRef(null);
  const pendingTransfer = useRef(null);
  const endpoint = useRef(spaceExport ? null : "/api/assistant");
  const accessCode = useRef("");
  const conversation = useRef([]);

  function update(values) {
    current.current = { ...current.current, ...values };
    setUi(current.current);
  }

  function announce(message, values = {}) {
    const { replyLanguage, sound, listening } = current.current;
    update({ message, ...values });
    if (!listening) speak(message, replyLanguage, sound);
  }

  function closeMic() {
    microphone.current?.close();
  }

  function halt(reason = "stopped") {
    if (reason !== "transferAmount") pendingTransfer.current = null;
    revision.current += 1;
    assistantRequest.current?.abort();
    closeMic();
    const state = current.current;
    const view = state.view.startsWith("export:") || state.view.startsWith("preview:") ? "home" : state.view;
    announce(notice[reason], { view, phase: reason === "stopped" ? "stopped" : "blocked", transaction: null, ambiguity: null, highlight: null });
  }

  function offline() {
    return current.current.offline || !current.current.connected;
  }

  function withStorageLock(callback) {
    // Serialize writes and run the final phase check again after acquiring the lock.
    return navigator.locks?.request ? navigator.locks.request(storageKey, callback) : Promise.resolve(callback());
  }

  function freshest() {
    return current.current.persisted ? readDemo() : current.current.data;
  }

  function commit(transaction) {
    const token = revision.current;
    return withStorageLock(() => {
      const state = current.current;
      if (token !== revision.current || state.transaction !== transaction) return;
      const data = freshest();
      const outcome = applyTransaction(data, transaction, state.view, Date.now(), offline());
      if (!outcome.ok) return halt(outcome.reason);
      const persisted = saveDemo(outcome.data);
      const response = transaction.intent.goal === "add_reminders"
        ? savedRemindersReply(outcome.response, outcome.data.reminders.length - data.reminders.length, state.replyLanguage)
        : outcome.response;
      announce(response, {
        data: outcome.data, persisted, view: outcome.view, phase: "done",
        transaction: null, highlight: null, step: state.route.length,
      });
    }).catch(() => halt("changed"));
  }

  async function run(intent, reviewReminder) {
    const token = ++revision.current;
    const transaction = { id: newId(), intent, phase: "acting" };
    const data = freshest();
    const start = observe(current.current.view, data, intent) ? current.current.view : "home";
    const route = planRoute(start, intent, data);
    if (!route) return halt("changed");
    update({ data, view: start, phase: "acting", transaction, ambiguity: null, route, step: 0, highlight: null });
    if (intent.risk_level === "high" && offline()) {
      for (let attempt = 1; attempt <= 2 && offline(); attempt += 1) {
        update({ message: caption(`Reconnecting · attempt ${attempt} of 2`, "कनेक्शन दोबारा जोड़ रहे हैं।", "Connection dobara jod rahe hain.") });
        await wait(650);
        if (token !== revision.current) return;
      }
      if (offline()) return halt("offline");
    }
    for (const [index, step] of route.entries()) {
      if (token !== revision.current) return;
      if (intent.risk_level === "high" && offline()) return halt("offline");
      const screen = observe(current.current.view, current.current.data, intent);
      const control = [...(screen?.rows ?? []), screen?.back, { id: "home", to: "home" }]
        .find((candidate) => candidate?.id === step.control && candidate.to === step.next);
      if (current.current.view !== step.view || !control) return halt("changed");
      update({ highlight: control.id, step: index, message: caption(step.label, step.label, step.label) });
      await wait(1000);
      if (token !== revision.current) return;
      update({ view: step.next, highlight: null, step: index + 1 });
    }
    if (intent.risk_level === "low") {
      if (!reviewReminder) return commit(transaction);
      return announce(notice.reminderReview, {
        phase: "reminderReview", transaction: { ...transaction, phase: "reminderReview", deadline: Date.now() + 90_000 },
      });
    }
    if (offline()) return halt("offline");
    announce(taskSummary(intent).prompt, {
      phase: "confirm", transaction: { ...transaction, phase: "confirm", deadline: Date.now() + 90_000 },
    });
  }

  function process(raw, source, confidence, { localResult, ...context } = {}) {
    const state = current.current;
    const result = localResult ?? interpret(raw, state.data, { confidence, ...context });
    update({ diagnostic: result, route: [], highlight: null, step: 0 });
    if (result.kind === "blocked") {
      if (result.reason === "transferAmount" && result.intent?.goal === "send_money") {
        pendingTransfer.current = { raw, expiresAt: Date.now() + 90_000 };
      }
      return halt(result.reason);
    }
    if (result.kind === "lookup") {
      const data = freshest();
      const { bills, total } = pendingBillSummary(data);
      const message = pendingBillsReply(bills.length, total, state.replyLanguage);
      const readout = bills.map(({ name, amount }) => `${name}, ${currency(amount)}.`).join(" ");
      announce({ ...message, readout }, { data, view: "pending-bills", phase: "records", transaction: null, ambiguity: null });
      return;
    }
    if (result.kind === "clarify") {
      announce(clarification(result, state.replyLanguage), {
        phase: "clarify", transaction: null,
        ambiguity: { raw, source, confidence, context, result },
      });
      return;
    }
    void run(result.intent, Boolean(context.proposal));
  }

  function choose(choice) {
    const pending = current.current.ambiguity;
    if (!pending || !pending.result.choices.includes(choice)) return;
    const original = pending.result.corrected && !pending.context.proposal ? pending.result.normalized : pending.raw;
    process(original, pending.source, pending.confidence, {
      ...pending.context, selected: { ...pending.context.selected, [choice.key]: choice.id },
    });
  }

  async function requestModel(text, source, confidence) {
    if (!endpoint.current) return halt("modelUnavailable");
    assistantRequest.current?.abort();
    const controller = new AbortController();
    assistantRequest.current = controller;
    const token = ++revision.current;
    update({ phase: "thinking", message: modelStatus, transaction: null, ambiguity: null, diagnostic: null, route: [], step: 0 });
    try {
      const { data, replyLanguage } = current.current;
      const demo = Object.fromEntries(["mandates", "bills", "tickets"].map((group) => [
        group, Object.fromEntries(data[group].map(({ id, status }) => [id, status])),
      ]));
      const response = await fetch(endpoint.current, {
        method: "POST", headers: {
          "Content-Type": "application/json", ...(accessCode.current ? { "X-Vanipilot-Access": accessCode.current } : {}),
        },
        body: JSON.stringify({ text, locale: replyLanguage, history: conversation.current, demo }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(63_000)]),
      });
      const responseBody = await response.json();
      if (token !== revision.current) return;
      if (!response.ok) {
        if (responseBody.error === "access") {
          accessCode.current = "";
          update({ assistant: { ...current.current.assistant, mode: "locked" } });
        }
        return halt(modelError[responseBody.error] ?? "modelUnavailable");
      }
      if (responseBody.result?.kind === "action") {
        return process(text, source, confidence, { proposal: responseBody.result });
      }
      const answer = responseBody.result?.answer;
      if (typeof answer !== "string" || !answer.trim() || answer.length > 1200) return halt("modelUnavailable");
      conversation.current = [...conversation.current, { role: "user", content: text }, { role: "assistant", content: answer }].slice(-4);
      const locale = replyLocale(answer, replyLanguage);
      announce({
        ...caption(answer, answer, ""), spoken: answer, locale,
      }, { phase: { demo_records: "records", reference: "reference" }[responseBody.result.origin] ?? "answered" });
    } catch {
      if (token === revision.current) halt("modelUnavailable");
    } finally {
      if (assistantRequest.current === controller) assistantRequest.current = null;
    }
  }

  async function unlockAssistant(code) {
    if (!endpoint.current) return false;
    const response = await fetch(endpoint.current, {
      method: "POST", headers: {
        "Content-Type": "application/json", "X-Vanipilot-Probe": "1", "X-Vanipilot-Access": code,
      },
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (!response?.ok) return false;
    const status = await response.json().catch(() => null);
    if (status?.mode !== "model") return false;
    accessCode.current = code;
    update({ assistant: status });
    return true;
  }

  function saveReviewedReminders() {
    const state = current.current;
    if (state.phase !== "reminderReview") return;
    if (Date.now() >= state.transaction.deadline) return halt("expired");
    const transaction = { ...state.transaction, phase: "acting" };
    update({ phase: "acting", transaction });
    void commit(transaction);
  }

  function accept(origin) {
    const state = current.current;
    if (state.phase !== "confirm") return;
    if (offline()) return halt("offline");
    const code = String(1000 + Math.floor(Math.random() * 9000));
    const transaction = approvalStep(state.transaction, origin, Date.now(), code);
    if (!transaction) return halt("expired");
    announce(notice[transaction.phase], { phase: transaction.phase, transaction });
  }

  function submit(raw, source = "text", confidence = null, speechLocale) {
    let text = raw.trim();
    if (!text) return;
    closeMic();
    const pending = pendingTransfer.current;
    pendingTransfer.current = null;
    if (pending && Date.now() < pending.expiresAt) {
      const merged = mergeTransferFollowUp(pending.raw, text);
      if (merged) {
        raw = merged;
        text = merged;
      }
    }
    const state = current.current;
    if (containsCredential(text)) {
      update({ transcript: "", diagnostic: null, interim: "" });
      return halt("credential");
    }
    update({ transcript: text, source, interim: "", replyLanguage: replyLocale(text, speechLocale) });
    if (isStop(text)) return halt();
    if (isGreeting(text)) {
      const greeting = current.current.replyLanguage === "hi-IN"
        ? "नमस्ते! मैं VaniPilot हूँ। मैं आवाज़ से डेमो फ़ोन के काम, दस्तावेज़ और रिमाइंडर संभालने में मदद करता हूँ।"
        : "Hello! I’m VaniPilot. I help you use voice to manage demo phone tasks, documents, and reminders.";
      return announce({ ...caption(greeting, greeting, ""), spoken: greeting, locale: current.current.replyLanguage }, {
        phase: "answered", diagnostic: null, route: [], transaction: null, ambiguity: null,
      });
    }
    const verdict = approval(text);
    const uncertain = Number.isFinite(confidence) && confidence > 0 && confidence < 0.75;
    if (state.phase === "reminderReview") {
      if (verdict === "reject") return halt();
      if (verdict === "approve" && !uncertain) return saveReviewedReminders();
      return announce(uncertain ? notice.confidence : notice.reminderReview);
    }
    if (state.phase === "acting") {
      // A decline is safe even when the recognizer was uncertain.
      if (verdict === "reject") halt();
      return;
    }
    if (["keypad", "manual"].includes(state.phase)) {
      if (verdict === "reject") halt();
      else announce(notice[state.phase]);
      return;
    }
    if (state.phase === "confirm" || state.phase === "clarify") {
      if (uncertain && verdict !== "reject") return announce(notice.confidence);
      const previous = state.diagnostic;
      const correction = interpret(text, state.data, { previous, confidence });
      if (correction.corrected) return process(text, source, confidence, { previous });
      if (verdict === "reject") return halt();
      if (state.phase === "confirm") {
        if (verdict === "approve" && uncertain) return announce(notice.confidence);
        if (verdict === "approve") return accept(source);
        return announce(notice.approveAgain);
      }
      const selected = resolveChoice(text, state.ambiguity.result.choices);
      if (selected) return choose(selected);
      return announce(clarification(state.ambiguity.result, state.replyLanguage));
    }
    const localResult = interpret(text, state.data, { confidence });
    const topic = matchQuestion(text);
    if (!uncertain && topic !== null && localResult.kind === "blocked") {
      assistantRequest.current?.abort();
      revision.current += 1;
      const locale = current.current.replyLanguage;
      const data = freshest();
      const answer = recordAnswer(topic, data, locale);
      announce({ ...caption(answer, answer, ""), spoken: answer, locale }, {
        phase: "records", data, view: recordViews[topic], diagnostic: null, route: [], step: 0, transaction: null, ambiguity: null,
      });
      return;
    }
    if (localResult.reason === "transferAmount" && localResult.intent?.goal === "send_money") {
      return process(text, source, confidence, { localResult });
    }
    if (localResult.kind !== "blocked" || source === "sample" || state.offline || !state.connected
      || ["demo", "checking", "misconfigured"].includes(state.assistant.mode)) {
      assistantRequest.current?.abort();
      revision.current += 1;
      return process(text, source, confidence, { localResult });
    }
    if (state.assistant.mode === "locked") return halt("modelLocked");
    if (uncertain) return halt("confidence");
    void requestModel(text, source, confidence);
  }

  function digit(key) {
    const state = current.current;
    if (state.phase !== "keypad") return;
    if (Date.now() >= state.transaction.deadline) return halt("expired");
    const transaction = tapDemoCode(state.transaction, key);
    update({ transaction });
    if (transaction.digits === 4) void commit(transaction);
  }

  function resetCode() {
    const tx = current.current.transaction;
    if (tx?.phase === "keypad" && tx.digits < 4) update({ transaction: { ...tx, digits: 0, wrongCode: false } });
  }

  function startAutomaticMic() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder
      || !window.AudioContext || !window.OfflineAudioContext || !window.Worker) {
      return announce(micError("Auto-detect needs microphone access. Choose a microphone language or type your command."));
    }
    decoder.current ??= speechDecoder();
    const recording = recordUtterance({
      listening: () => update({ listening: true, finishing: false, micStatus: "" }),
      finishing: () => update({ listening: false, finishing: true, micStatus: "Finishing transcription…" }),
      async result(audio, signal) {
        const result = audio && await decoder.current.transcribe(audio, signal, (status) => {
          update({ micStatus: status === "loading" ? "Preparing auto-detect. First use downloads speech files…" : "Transcribing on this device…" });
        });
        if (signal.aborted) return;
        closeMic();
        if (!result?.transcript) return announce(notice.noise);
        submit(result.transcript, "mic", null, result.language);
      },
      error(failure) {
        closeMic();
        console.warn("VaniPilot microphone:", failure?.message ?? "unknown error");
        announce(micError(failure?.name === "NotAllowedError"
          ? "Microphone access was denied. Allow access in your browser or type your command."
          : "Auto-detect could not transcribe. Try again, choose a microphone language, or type your command."));
      },
    });
    microphone.current = {
      finish: recording.finish,
      close() {
        recording.close();
        microphone.current = null;
        update({ listening: false, finishing: false, micStatus: "", interim: "" });
      },
    };
    update({ finishing: true, micStatus: "Opening microphone…", interim: "" });
    void recording.start();
  }

  function startMic() {
    if (current.current.phase === "thinking") return;
    if (microphone.current) {
      microphone.current.finish();
      return;
    }
    window.speechSynthesis?.cancel();
    const selected = current.current.language;
    if (selected === "auto") return startAutomaticMic();
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!window.isSecureContext || !Recognition) {
      announce(caption("Browser mic is unavailable here. Dictate into the command field or use an example.", "ब्राउज़र माइक उपलब्ध नहीं है। उदाहरण या टेक्स्ट फ़ील्ड इस्तेमाल करें।", "Mic uplabdh nahi. Misaal ya text field istemal karein."));
      return;
    }
    const rec = new Recognition();
    rec.lang = selected;
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    let final = [];
    let silence;
    let settle;
    let ended = false;
    let stopping = false;
    const overall = setTimeout(requestFinish, 25_000);
    function close() {
      if (ended) return;
      ended = true;
      clearTimeout(silence);
      clearTimeout(settle);
      clearTimeout(overall);
      microphone.current = null;
      rec.abort();
      update({ listening: false, finishing: false, interim: "" });
    }
    function complete() {
      if (ended) return;
      close();
      if (!final.length) return announce(notice.noise);
      const scored = final.map(({ confidence }) => confidence).filter((value) => value > 0 && value <= 1);
      submit(final.map(({ transcript }) => transcript).join(" "), "mic", scored.length ? Math.min(...scored) : null, selected);
    }
    function requestFinish() {
      if (ended || stopping) return;
      stopping = true;
      clearTimeout(silence);
      update({ finishing: true });
      // Let the recognizer deliver a final transcript from the buffered audio.
      settle = setTimeout(complete, 4000);
      try {
        rec.stop();
      } catch {
        complete();
      }
    }
    microphone.current = { close, finish: requestFinish };
    rec.onresult = (event) => {
      if (ended) return;
      final = Array.from(event.results).filter(({ isFinal }) => isFinal).map((row) => row[0]);
      const pieces = Array.from(event.results).map((row) => row[0].transcript);
      const latest = event.results[event.results.length - 1];
      if (latest?.isFinal && final.length === 1 && busy(current.current.phase) && isStop(latest[0].transcript)) return halt();
      update({ interim: pieces.join(" ") });
      clearTimeout(silence);
      if (latest?.isFinal && !stopping) silence = setTimeout(requestFinish, 2500);
    };
    rec.onend = complete;
    rec.onerror = ({ error }) => {
      if (ended) return;
      close();
      if (error === "no-speech") return announce(notice.noise);
      announce(caption("Mic unavailable. Try device dictation or an example below.", "माइक उपलब्ध नहीं है। डिक्टेशन या उदाहरण आज़माइए।", "Mic uplabdh nahi. Dictation ya misaal aazmaiye."));
    };
    try {
      rec.start();
      update({ listening: true, interim: "" });
    } catch {
      close();
      announce(notice.noise);
    }
  }

  function reset() {
    const token = ++revision.current;
    assistantRequest.current?.abort();
    pendingTransfer.current = null;
    conversation.current = [];
    closeMic();
    window.speechSynthesis?.cancel();
    update({
      ...initial(), phase: "idle", language: current.current.language, sound: current.current.sound,
      assistant: current.current.assistant, connected: navigator.onLine,
    });
    void withStorageLock(() => {
      if (token !== revision.current) return;
      const data = sampleState();
      update({ data, persisted: saveDemo(data) });
    });
  }

  function showAlert(row) {
    const message = reminderCaption(row.title);
    const alerts = [{ id: newId(), message }, ...current.current.alerts].slice(0, 3);
    if (!busy(current.current.phase) && !current.current.listening) speak(message, current.current.replyLanguage, current.current.sound);
    update({ alerts });
  }

  useEffect(() => {
    update({ data: readDemo(), connected: navigator.onLine });
    const probe = new AbortController();
    const probeOptions = { signal: AbortSignal.any([probe.signal, AbortSignal.timeout(8000)]), cache: "no-store" };
    async function probeAssistant() {
      if (spaceExport) {
        const config = await fetch("/assistant-config.json", probeOptions);
        if (!config.ok) return { mode: "demo" };
        const { assistantOrigin } = await config.json();
        if (!assistantOrigin) return { mode: "demo" };
        const origin = new URL(assistantOrigin);
        if (origin.protocol !== "https:" || origin.origin !== assistantOrigin) return { mode: "demo" };
        endpoint.current = `${origin.origin}/api/assistant`;
      }
      const response = await fetch(endpoint.current, probeOptions);
      return response.ok ? response.json() : { mode: "demo" };
    }
    void probeAssistant()
      .then((status) => { if (!probe.signal.aborted) update({ assistant: status }); })
      .catch(() => { if (!probe.signal.aborted) update({ assistant: { mode: "demo" } }); });
    window.speechSynthesis?.getVoices();
    const network = () => update({ connected: navigator.onLine });
    const sync = (event) => {
      if (event.key === storageKey && current.current.persisted) update({ data: readDemo() });
    };
    let active = true;
    function check() {
      const tx = current.current.transaction;
      const now = Date.now();
      if (tx?.deadline && now >= tx.deadline) halt("expired");
      if (document.visibilityState !== "visible" || !current.current.data.reminders.some(({ next }) => next !== null && next <= now)) return;
      void withStorageLock(() => {
        if (!active) return;
        const { data, due } = collectDue(freshest(), Date.now());
        if (!due.length) return;
        update({ data, persisted: saveDemo(data) });
        if (due.length === 1) showAlert(due[0]);
        if (due.length > 1) showAlert({ title: due.map(({ title }) => title).join(", ") });
      }).catch(() => {});
    }
    window.addEventListener("online", network);
    window.addEventListener("offline", network);
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", check);
    const interval = setInterval(check, 1000);
    return () => {
      active = false;
      revision.current += 1;
      probe.abort();
      assistantRequest.current?.abort();
      closeMic();
      decoder.current?.close();
      clearInterval(interval);
      window.removeEventListener("online", network);
      window.removeEventListener("offline", network);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return {
    ui, submit, startMic, stop: () => halt(), choose, digit, resetCode, reset, showAlert,
    unlockAssistant, saveReviewedReminders,
    navigate(view) { if (!busy(current.current.phase) && !current.current.listening) update({ view }); },
    approve: () => accept("accessibility"),
    finish() {
      if (current.current.phase === "manual") void commit(current.current.transaction);
    },
    settings(values) {
      if (values.language) closeMic();
      if (values.sound === false) window.speechSynthesis?.cancel();
      update(values);
    },
    dismissAlert(id) { update({ alerts: current.current.alerts.filter((alert) => alert.id !== id) }); },
  };
}
