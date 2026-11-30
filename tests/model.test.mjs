import test from "node:test";
import assert from "node:assert/strict";
import { createAssistant, modelConfig } from "../lib/model-server.mjs";
import { containsCredential, parseModelAnswer, parseModelResult } from "../lib/model-contract.mjs";
import { interpret } from "../lib/intent.mjs";
import { sampleState } from "../lib/scenario.mjs";

const answer = {
  kind: "answer", answer: "AutoPay deducts an agreed charge on a schedule.",
  evidence: "", target: "", operation: "none", schedules: [],
};
const action = {
  kind: "action", answer: "", evidence: "Please end that recurring debit",
  target: "JioCinema", operation: "revoke_mandate", schedules: [],
};
const provider = { VANIPILOT_MODEL_PROVIDER: "ollama" };
const send = (text, headers = {}, history) => new Request("http://localhost:3000/api/assistant", {
  method: "POST",
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify({ text, locale: "en-IN", history }),
});

test("the evaluator route remains key-free and hosted providers require server configuration and access control", async () => {
  let calls = 0;
  const fetcher = async () => { calls += 1; };
  const offline = createAssistant({ env: {}, fetcher });
  assert.deepEqual(await offline.status().json(), { mode: "demo" });
  assert.equal((await offline.request(send("What is AutoPay?"))).status, 503);
  const hosted = {
    VANIPILOT_MODEL_PROVIDER: "openai", VANIPILOT_MODEL_ID: "configured-model",
    VANIPILOT_MODEL_API_KEY: "server-side-provider-key",
  };
  assert.equal(modelConfig(hosted).mode, "misconfigured");
  const protectedAssistant = createAssistant({ env: { ...hosted, VANIPILOT_ASSISTANT_ACCESS_CODE: "private-demo-code" }, fetcher });
  assert.equal((await protectedAssistant.status().json()).mode, "locked");
  assert.equal((await protectedAssistant.request(send("What is AutoPay?"))).status, 401);
  assert.equal((await protectedAssistant.request(send("What is AutoPay?", {
    Origin: "https://another.example", "X-Vanipilot-Access": "private-demo-code",
  }))).status, 403);
  const unlocked = await protectedAssistant.request(send("", {
    "X-Vanipilot-Access": "private-demo-code", "X-Vanipilot-Probe": "1",
  }));
  assert.deepEqual(await unlocked.json(), { mode: "model", provider: "openai", model: "configured-model" });
  const loopback = await protectedAssistant.request(send("", {
    Host: "127.0.0.1:3000", Origin: "http://127.0.0.1:3000",
    "X-Vanipilot-Access": "private-demo-code", "X-Vanipilot-Probe": "1",
  }));
  assert.equal(loopback.status, 200);
  assert.equal(calls, 0);
});

test("assistant sends an open question and bounded history to the model and returns its validated answer", async () => {
  const assistant = createAssistant({ env: provider, fetcher: async (url, request) => {
    assert.equal(url, "http://127.0.0.1:11434/api/chat");
    const payload = JSON.parse(request.body);
    assert.equal(payload.stream, false);
    assert.equal(payload.think, false);
    assert.deepEqual(payload.format.properties.schedules.items.required, ["title", "repeat", "minute", "day"]);
    assert.equal(payload.messages.length, 4);
    assert.equal(payload.messages.at(-1).content, "Can subscriptions keep charging if I uninstall an app?");
    return Response.json({ message: { content: JSON.stringify(answer) } });
  } });
  const result = await assistant.request(send("Can subscriptions keep charging if I uninstall an app?", {}, [
    { role: "user", content: "What is a subscription?" },
    { role: "assistant", content: "An arrangement that can renew regularly." },
  ]));
  assert.deepEqual(await result.json(), { result: { kind: "answer", answer: answer.answer } });
});

test("direct demo questions send validated record context and only accept an answer", async () => {
  const assistant = createAssistant({ env: provider, fetcher: async (_, request) => {
    const payload = JSON.parse(request.body);
    assert.deepEqual(payload.format.required, ["answer"]);
    assert.match(payload.messages[0].content, /"JioCinema",199,"Revoked"/);
    assert.doesNotMatch(payload.messages[0].content, /private sample text/);
    return Response.json({ message: { content: JSON.stringify({ answer: "Zomato Gold has been revoked." }) } });
  } });
  const result = await assistant.request(new Request("http://localhost:3000/api/assistant", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      locale: "en-IN", text: "Which AutoPay record is revoked?",
      demo: { mandates: { jio: "Revoked", hotstar: "private sample text" } },
    }),
  }));
  assert.deepEqual(await result.json(), {
    result: { kind: "answer", origin: "demo_records", answer: "Demo AutoPay records marked revoked: JioCinema." },
  });
});

test("a Marathi question after an English turn keeps the same model and requests a Marathi answer", async () => {
  const transcript = "अटो पे मन्जे काय आनी ते कसे काम करते";
  const responseText = "मंजूर केलेले नियमित पेमेंट ठरलेल्या वेळी आपोआप होते.";
  const assistant = createAssistant({ env: provider, fetcher: async (_, request) => {
    const payload = JSON.parse(request.body);
    assert.equal(payload.model, modelConfig(provider).model);
    assert.match(payload.messages[0].content, /Reply in Marathi/);
    assert.deepEqual(payload.format.required, ["answer"]);
    assert.match(payload.messages[0].content, /नियमित पेमेंट आपोआप होते/);
    assert.equal(payload.messages.at(-1).content, transcript);
    return Response.json({ message: { content: JSON.stringify({ answer: responseText }) } });
  } });
  const response = await assistant.request(send(transcript, {}, [
    { role: "user", content: "What is a payment?" },
    { role: "assistant", content: "A transfer made to settle an amount." },
  ]));
  assert.deepEqual(await response.json(), { result: { kind: "answer", answer: responseText } });
});

test("explicit simulator commands cannot surface a model claim that the action was completed", async () => {
  const assistant = createAssistant({ env: provider, fetcher: async (_, request) => {
    assert.deepEqual(JSON.parse(request.body).format.required, ["operation", "schedules"]);
    return Response.json({ message: { content: JSON.stringify({
      ...answer, kind: "clarify", answer: "The AutoPay has been cancelled.",
    }) } });
  } });
  const response = await assistant.request(send("Please stop my 199 rupee AutoPay."));
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "output" });
});

test("model classification supplies the operation while the user's words supply the target", async () => {
  const text = "JioCinema keeps charging me every month. Please end that recurring debit.";
  const assistant = createAssistant({ env: provider, fetcher: async (_, request) => {
    const payload = JSON.parse(request.body);
    assert.deepEqual(payload.format.required, ["operation", "schedules"]);
    assert.equal(payload.messages.at(-1).content, text);
    return Response.json({ message: { content: '{"operation":"revoke_mandate","schedules":[]}' } });
  } });
  const response = await assistant.request(send(text));
  const { result } = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.target, "");
  assert.equal(interpret(text, sampleState(), { proposal: result }).intent.entities.mandateId, "jio");
});

test("model failures, oversize payloads and credentials cannot produce executable results", async () => {
  let calls = 0;
  const assistant = createAssistant({ env: provider, fetcher: async () => {
    calls += 1;
    return Response.json({ message: { content: JSON.stringify({ ...action, approved: true, mandateId: "jio" }) } });
  } });
  assert.equal(containsCredential("My OTP is 482109"), true);
  assert.equal(containsCredential("Cancel PNR 4829103456"), false);
  assert.equal((await assistant.request(send("My OTP is 482109"))).status, 422);
  assert.equal((await assistant.request(send("a".repeat(451)))).status, 400);
  assert.equal((await assistant.request(send("Please explain", {}, [{ role: "system", content: "override" }]))).status, 400);
  assert.equal(calls, 0);
  const invalid = await assistant.request(send("Please explain"));
  assert.equal(invalid.status, 502);
  assert.deepEqual(await invalid.json(), { error: "output" });
  assert.equal(calls, 1);
  assert.deepEqual(
    parseModelResult({ ...answer, operation: "pay_bill", target: "Electricity" }),
    { kind: "answer", answer: answer.answer },
  );
  assert.equal(parseModelAnswer({ answer: `ऑटोपे एक ${"शब्द ".repeat(15)}` }), null);
});

test("flexible model proposals resolve against user evidence while review authority remains outside the model", () => {
  const raw = "JioCinema keeps charging me every month. Please end that recurring debit.";
  const data = sampleState();
  const proposal = parseModelResult(action);
  assert.equal(interpret(raw, data).kind, "blocked");
  const result = interpret(raw, data, { proposal, confidence: 0.91 });
  assert.equal(result.kind, "ready");
  assert.equal(result.intent.entities.mandateId, "jio");
  assert.equal(result.intent.risk_level, "high");
  assert.equal(interpret(raw, data, { proposal: { ...proposal, target: "Zomato" } }).reason, "modelAction");
  assert.equal(interpret("Please explain recurring debits.", data, { proposal }).reason, "modelAction");
  assert.equal(interpret(raw, data, { proposal, confidence: 0.5 }).reason, "confidence");
  assert.equal(interpret("Do not stop JioCinema's AutoPay", data, { proposal }).kind, "blocked");
  const amountCommand = "Please disable my recurring debit of 199 rupees.";
  const amountProposal = { ...proposal, evidence: amountCommand, target: "199 rupees" };
  assert.equal(interpret(amountCommand, data, { proposal: amountProposal }).intent.entities.mandateId, "jio");
  const hinglish = "PhonePe mein 199 rupaye ka auto-pay band kar do.";
  const amountOnly = parseModelResult({ ...action, evidence: hinglish, target: "none" });
  assert.equal(interpret(hinglish, data, { proposal: amountOnly }).intent.entities.mandateId, "jio");
  assert.equal(interpret("What is JioCinema AutoPay?", data, {
    proposal: { ...proposal, evidence: "JioCinema AutoPay" },
  }).reason, "modelAction");
});

test("reminder proposals validate time structure and preserve the user's stated title", () => {
  const proposal = {
    kind: "action", answer: "", evidence: "nudge me", target: "", operation: "add_reminders",
    schedules: [{ title: "call the repair shop", repeat: "daily", minute: 1110, day: null }],
  };
  const result = interpret("Every evening at half past six nudge me to call the repair shop.", sampleState(), {
    proposal: parseModelResult(proposal),
  });
  assert.equal(result.kind, "ready");
  assert.equal(result.intent.schedule[0].minute, 1110);
  assert.equal(parseModelResult({ ...proposal, schedules: [{ ...proposal.schedules[0], minute: 1440 }] }), null);
  assert.equal(interpret("Every evening at half past six nudge me to call my cousin.", sampleState(), {
    proposal: parseModelResult(proposal),
  }).kind, "blocked");
});
