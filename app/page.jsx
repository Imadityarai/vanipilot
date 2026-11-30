"use client";

import { useEffect, useRef, useState } from "react";
import { usePilot } from "./use-pilot";
import { apps, languages, presets, scenarios, scheduleLabel } from "../lib/scenario.mjs";
import { actionControl, observe } from "../lib/screens.mjs";
import { taskSummary } from "../lib/session.mjs";

const paths = {
  wave: "M3 10v4m4-7v10m5-13v16m5-13v10m4-7v4",
  mic: "M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3Zm-7-3a7 7 0 0 0 14 0m-7 7v3m-3 0h6",
  card: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-2 5h20M6 15h4",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8m-8 4h6",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 8-3 10h18c0-2-3-3-3-10m-8 13a2 2 0 0 0 4 0",
  bolt: "m13 2-9 12h7l-1 8 10-12h-7l1-8Z",
  train: "M5 15V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Zm0-5h14M8 21l2-3m6 3-2-3m-5-4h.1m5.9 0h.1",
  person: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  arrow: "m9 5 7 7-7 7",
  back: "m15 5-7 7 7 7",
  enter: "M20 5v7a3 3 0 0 1-3 3H4m6-6-6 6 6 6",
  check: "m5 12 4 4L19 6",
  shield: "m12 22 1-.5c3.3-1.6 7-4.6 7-10V5l-8-3-8 3v6.5c0 5.4 3.7 8.4 7 10ZM8.5 12l2 2 5-5",
  settings: "M4 7h16M4 17h16M8 4v6m8 4v6",
  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm6 11v-7h6v7",
  stop: "M7 7h10v10H7z",
  wifi: "M3 9a14 14 0 0 1 18 0M6 13a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0m-3 3h.01",
  volume: "M11 5 6 9H3v6h3l5 4Zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12",
  close: "m6 6 12 12M18 6 6 18",
  play: "m8 5 12 7-12 7Z",
};

function Icon({ name, size = 20 }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] ?? paths.arrow} /></svg>;
}

function AppTile({ name }) {
  const app = apps[name];
  return <span aria-hidden="true" className={`app-tile ${app.color}`}>{name === "reminders" ? <Icon name="bell" size={23} /> : app.short}</span>;
}

const phaseLabels = {
  idle: "Ready", thinking: "Waiting for model", answered: "Model replied", records: "From demo records", reference: "From NPCI reference",
  acting: "Navigating", clarify: "Choose a match", confirm: "Needs approval", reminderReview: "Review the schedule",
  keypad: "Demo keypad", manual: "Final approval", done: "Completed", blocked: "Needs another try", stopped: "Stopped",
};
const sourceLabels = { mic: "Browser mic", text: "Text or device dictation", sample: "Example transcript" };
const activePhases = ["thinking", "acting", "clarify", "confirm", "keypad", "manual", "reminderReview"];
const assistantLabels = {
  checking: "Checking model",
  demo: "VaniPilot · local similarity model",
  misconfigured: "Local similarity model · server unavailable",
  locked: "Model locked · open Settings",
};

function Settings({ pilot }) {
  const { ui, settings } = pilot;
  const [confirmReset, setConfirmReset] = useState(false);
  const [code, setCode] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState(false);

  async function unlock(event) {
    event.preventDefault();
    setUnlocking(true);
    setUnlockError(false);
    const unlocked = await pilot.unlockAssistant(code.trim());
    setUnlocking(false);
    setUnlockError(!unlocked);
    if (unlocked) setCode("");
  }
  return <details className="settings">
    <summary><Icon name="settings" size={17} /> <span>Settings</span></summary>
    <div className="settings-content">
      <label className="toggle"><input type="checkbox" checked={ui.sound} onChange={(event) => settings({ sound: event.target.checked })} /> Spoken replies</label>
      <label className="toggle"><input type="checkbox" checked={ui.offline} onChange={(event) => settings({ offline: event.target.checked })} /> Simulate offline</label>
      {ui.assistant.mode === "locked" && <form className="assistant-access" onSubmit={unlock}>
        <label htmlFor="assistant-code">Assistant access code</label>
        <input id="assistant-code" type="password" autoComplete="off" maxLength={128} value={code} onChange={(event) => setCode(event.target.value)} />
        <button type="submit" className="text-button" disabled={unlocking || !code.trim()}>{unlocking ? "Checking code…" : "Enable model"}</button>
        {unlockError && <p role="status">Access code rejected or server unavailable.</p>}
      </form>}
      {ui.assistant.mode === "model" && <p>Questions and commands are sent to the configured model. Approvals stay in the simulator.</p>}
      {confirmReset ? <div className="reset-controls"><p>Clear all sample changes and reminders on this browser?</p>
        <button type="button" onClick={() => { pilot.reset(); setConfirmReset(false); }}>Clear demo</button>
        <button type="button" onClick={() => setConfirmReset(false)}>Keep data</button>
      </div> : <button type="button" className="text-button" onClick={() => setConfirmReset(true)}>Reset demo</button>}
    </div>
  </details>;
}

function PhoneRow({ row, highlight, disabled, visit, onPreview }) {
  const className = `phone-row${highlight === row.id ? " focused-control" : ""}`;
  const inside = <>
    {row.icon && <span className="row-icon"><Icon name={row.icon} size={18} /></span>}
    <span className="row-text"><strong>{row.label}</strong>{row.detail && <small>{row.detail}</small>}</span>
    {row.status && <span className={`row-status ${row.status.toLowerCase()}`}>{row.status}</span>}
    {row.to && <Icon name="arrow" size={16} />}
  </>;
  if (row.href) return <a className={className} href={row.href} target="_blank" rel="noreferrer">{inside}</a>;
  if (row.to) return <button type="button" className={className} disabled={disabled} onClick={() => visit(row.to)}>{inside}</button>;
  return <div className={className}>{inside}
    {onPreview && <button type="button" className="preview-sound" aria-label={`Preview alert for ${row.label}`} onClick={onPreview}><Icon name="volume" size={17} /></button>}
  </div>;
}

function ApprovalPanel({ pilot }) {
  const { ui } = pilot;
  const { phase, transaction, ambiguity } = ui;
  if (phase === "clarify") return <section className="gate" aria-labelledby="choose-title">
    <h3 id="choose-title">Which one did you mean?</h3>
    <p>Say its name or option number.</p>
    {ambiguity.result.choices.map((choice, index) => <button type="button" className="choice" key={choice.id} onClick={() => pilot.choose(choice)}>
      <span>{index + 1}</span><span><strong>{choice.label}</strong><small>{choice.detail}</small></span>
    </button>)}
  </section>;
  if (!transaction) return null;
  if (phase === "reminderReview") return <section className="gate" aria-labelledby="schedule-title">
    <h3 id="schedule-title">Review reminders</h3>
    {transaction.intent.schedule.map((item, index) => <p key={index}><strong>{item.title}</strong> · {scheduleLabel(item)}</p>)}
    <div className="gate-actions">
      <button type="button" className="approve" onClick={pilot.saveReviewedReminders}>Save reminders</button>
      <button type="button" className="reject" onClick={pilot.stop}>Cancel</button>
    </div>
  </section>;
  const summary = taskSummary(transaction.intent);
  if (phase === "confirm") return <section className="gate" aria-labelledby="confirm-title">
    <div className="gate-label"><Icon name="shield" size={17} /> Your approval is required</div>
    <h3 id="confirm-title">{summary.title}</h3>
    <p className="gate-detail">{summary.detail}</p>
    <p>Tap the mic and say <strong>“Haan”</strong> or <strong>“Nahi.”</strong></p>
    <div className="gate-actions">
      <button type="button" className="approve" onClick={pilot.approve}>Approve with tap</button>
      <button type="button" className="reject" onClick={pilot.stop}>Cancel</button>
    </div>
  </section>;
  if (phase === "keypad") return <section className="gate keypad" aria-labelledby="code-title">
    <h3 id="code-title">Demo keypad</h3>
    <p>Tap the digits shown below.</p>
    <div className="code" aria-label={`Demo code ${transaction.code.split("").join(" ")}`}>{transaction.code.split("").map((value, index) =>
      <span key={index} className={index < transaction.digits ? "filled" : ""}>{value}</span>)}</div>
    {transaction.wrongCode && <p className="key-error" role="status">Code restarted. Try the displayed digits.</p>}
    <div className="keys">
      {"123456789".split("").map((value) => <button key={value} type="button" onClick={() => pilot.digit(value)}>{value}</button>)}
      <button type="button" className="key-label" onClick={pilot.resetCode}>Clear</button>
      <button type="button" onClick={() => pilot.digit("0")}>0</button>
      <button type="button" className="key-label reject" onClick={pilot.stop}>Cancel</button>
    </div>
  </section>;
  if (phase === "manual") return <section className="gate" aria-labelledby="manual-title">
    <div className="gate-label"><Icon name="shield" size={17} /> Approval received</div>
    <h3 id="manual-title">{summary.detail}</h3>
    <p>Complete this action in the simulator.</p>
    <button type="button" className="approve manual" onClick={pilot.finish}>
      {transaction.intent.goal === "share_document" ? "Send sample PDF" : "Cancel demo ticket"}
    </button>
  </section>;
  return null;
}

function Phone({ pilot }) {
  const { ui, navigate } = pilot;
  const intent = ui.transaction?.intent;
  const screen = observe(ui.view, ui.data, intent) ?? observe("home", ui.data, null);
  const disabled = ui.listening || activePhases.includes(ui.phase);
  const highlight = ui.highlight ?? (ui.phase === "confirm" ? actionControl[intent?.goal] : null);
  const [clock, setClock] = useState("");
  useEffect(() => {
    const read = () => setClock(new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: false }));
    read();
    const ticker = setInterval(read, 15_000);
    return () => clearInterval(ticker);
  }, []);
  return <section id="demo-phone" className="phone-panel" aria-label="Interactive Android simulator">
    <div className="phone-frame">
      <div className="phone-system">
        <span>{clock || "–:–"}</span>
        <span className="phone-camera" aria-hidden="true" />
        <span className="connection" aria-label={ui.offline || !ui.connected ? "Offline" : "Online"}><Icon name="wifi" size={16} /><span className="battery" /></span>
      </div>
      <div className="phone-content">
        <div className="phone-appbar">
          {screen.back ? <button type="button" className={`phone-back${highlight === screen.back.id ? " focused-control" : ""}`} disabled={disabled} onClick={() => navigate(screen.back.to)} aria-label={`Back to ${screen.back.label}`}><Icon name="back" size={17} /></button>
            : <span className="phone-brand"><Icon name="wave" size={20} /></span>}
          <span>{screen.app ? apps[screen.app].name : "VaniPilot"}</span>
          <span className="sim-label">Simulation</span>
        </div>
        <div className={`screen-body ${ui.view === "home" ? "launcher" : ""}`}>
          <h2>{screen.title}</h2>
          <p>{screen.subtitle}</p>
          {ui.view === "home" ? <div className="app-grid">
            {screen.rows.map((row) => <button type="button" className={highlight === row.id ? "focused-control" : undefined} disabled={disabled} key={row.id} onClick={() => navigate(row.to)}>
              <AppTile name={row.to} /><span>{row.label}</span>
            </button>)}
          </div> : <div className="phone-rows">
            {screen.rows.map((row) => <PhoneRow key={row.id} row={row} disabled={disabled} visit={navigate} highlight={highlight}
              onPreview={ui.view === "reminders" ? () => pilot.showAlert(ui.data.reminders.find(({ id }) => id === row.id)) : null} />)}
            {!screen.rows.length && <div className="empty-phone">{screen.emptyMessage
              ?? (ui.view === "reminders" ? "Ask VaniPilot to set a reminder." : "No messages in this demo chat yet.")}</div>}
          </div>}
          <ApprovalPanel pilot={pilot} />
        </div>
      </div>
      <div className="phone-footer">
        <div className="captions" aria-live="polite" aria-atomic="true">
          <strong lang={ui.message.locale ?? "hi"}>{ui.message.hi}</strong>{ui.message.roman && <span>{ui.message.roman}</span>}
        </div>
        <div className="phone-controls">
          <button type="button" className={highlight === "home" ? "focused-control" : undefined} aria-label="App launcher" disabled={disabled} onClick={() => navigate("home")}><Icon name="home" size={20} /></button>
          <button type="button" className="phone-stop" onClick={pilot.stop}><Icon name="stop" size={16} /> Ruko</button>
          <button type="button" className={`phone-mic ${ui.listening ? "listening" : ""}`} onClick={pilot.startMic} disabled={ui.finishing || ui.phase === "thinking"}
            aria-label={ui.finishing ? "Finishing transcription" : ui.listening ? "Finish listening from phone" : "Speak from phone"}><Icon name={ui.listening ? "wave" : "mic"} size={24} /></button>
        </div>
        <span className="gesture" aria-hidden="true" />
      </div>
    </div>
  </section>;
}

function Tracker({ ui }) {
  const active = ui.phase === "acting";
  const item = ui.route[ui.step];
  if (!ui.route.length) return null;
  return <div className="tracker">
    <div className="tracker-text"><strong>{active && item ? item.label : `${ui.step} / ${ui.route.length} navigation steps`}</strong>
      {active && item && <span>Step {ui.step + 1} of {ui.route.length}</span>}</div>
    <div className="progress" role="progressbar" aria-label="Navigation steps" aria-valuemin={0} aria-valuemax={ui.route.length} aria-valuenow={ui.step}>
      {ui.route.map((step, index) => <span className={index < ui.step ? "past" : index === ui.step && active ? "current" : ""} key={`${index}-${step.control}`} />)}
    </div>
  </div>;
}

export default function VaniPilot() {
  const pilot = usePilot();
  const { ui, submit } = pilot;
  const [command, setCommand] = useState("");
  const [showInput, setShowInput] = useState(false);
  const commandField = useRef(null);
  const status = ui.finishing ? "Microphone processing" : ui.listening ? "Listening" : phaseLabels[ui.phase];
  const allowNew = !activePhases.includes(ui.phase);
  const canEditTranscript = allowNew && !ui.listening && !ui.finishing && ui.source === "mic" && ui.transcript;
  const engine = ui.offline || !ui.connected ? "VaniPilot · local similarity model"
    : ui.assistant.mode === "model" ? `Model · ${ui.assistant.model}` : assistantLabels[ui.assistant.mode];
  function playExample(sample) {
    submit(sample.text, "sample", sample.confidence ?? null);
    if (window.matchMedia("(max-width: 680px)").matches) document.querySelector("#demo-phone")?.scrollIntoView({ block: "start" });
  }
  return <>
    <header className="masthead"><div className="mast-inner">
      <a className="brand" href="#top" aria-label="VaniPilot home"><span className="brand-icon"><Icon name="wave" size={26} /></span><span>Vani<span className="brand-light">Pilot</span></span></a>
      <div className="mast-actions"><span className="build-type">Voice-first prototype</span><Settings pilot={pilot} /></div>
    </div></header>
    <main id="top" className="shell">
      <div className="main-grid">
        <div className="intro">
          <h1>Your phone, <em>by voice.</em></h1>
          <p className="lede">Check bills, set reminders, and ask questions in your language. Switch languages between turns.</p>
          <section className="voice-card" aria-label="Voice controls">
            <div className="voice-card-top">
              <div className={`voice-mark ${ui.listening ? "listening" : ""}`}><Icon name="wave" size={23} /></div>
              <div className="voice-title"><h2>Voice command</h2><span className={`live-status ${ui.phase}`}>{status}</span></div>
              <button type="button" className="stop-button" onClick={pilot.stop} title="Ruko / Stop"><Icon name="stop" size={16} /> Stop</button>
            </div>
            <div className="voice-output">
              {ui.transcript && !ui.listening && !ui.finishing && <div className="source">{sourceLabels[ui.source]}</div>}
              {(ui.interim || (!ui.listening && !ui.finishing && ui.transcript)) && <p className="transcript" lang={ui.interim ? ui.language : ui.replyLanguage}>“{ui.interim || ui.transcript}”</p>}
              <p className="voice-response" lang={ui.finishing || ui.listening ? undefined : ui.message.locale} role="status">{ui.finishing ? ui.micStatus || "Finishing transcription…" : ui.listening ? "Listening for your voice…" : ui.message.en}</p>
              {canEditTranscript && <button type="button" className="text-button" onClick={() => {
                setCommand(ui.transcript);
                setShowInput(true);
                commandField.current?.focus();
              }}>Edit what I heard</button>}
              <Tracker ui={ui} />
            </div>
            <div className="voice-actions">
              <button type="button" className={`mic-button ${ui.listening ? "listening" : ""}`} onClick={pilot.startMic} aria-pressed={ui.listening} disabled={ui.finishing || ui.phase === "thinking"}>
                <Icon name={ui.listening ? "wave" : "mic"} size={21} /> {ui.finishing ? "Processing…" : ui.listening ? "Finish listening" : "Tap to speak"}
              </button>
              <div className="mic-language">
                <label htmlFor="mic-language">Microphone language</label>
                <select id="mic-language" value={ui.language} onChange={(event) => pilot.settings({ language: event.target.value })}>
                  <option value="auto">Auto-detect</option>
                  {Object.entries(languages).map(([value, label]) => <option key={value} value={value} lang={value}>{label}</option>)}
                </select>
              </div>
              <button type="button" className="input-button" aria-expanded={showInput} onClick={() => setShowInput(!showInput)}>{showInput ? "Hide text input" : "Type or dictate"}</button>
            </div>
            {showInput && <form className="command-form" onSubmit={(event) => { event.preventDefault(); if (command.trim()) { submit(command); setCommand(""); } }}>
              <label htmlFor="command">Command or reply</label>
              <div><input ref={commandField} id="command" autoFocus autoComplete="off" value={command} maxLength={450}
                onChange={(event) => setCommand(event.target.value)}
                placeholder={ui.assistant.mode === "model" ? "Ask a question or give a command" : "Use your keyboard or Wispr Flow"} />
                <button type="submit" disabled={!command.trim()} aria-label="Run command"><Icon name="enter" size={20} /></button></div>
            </form>}
            <div className="voice-meta">
              <span className="engine-status">{engine}</span>
              {ui.message.locale && !ui.listening && !ui.finishing && <span className="reply-language" lang={ui.message.locale}>{languages[ui.message.locale]}</span>}
            </div>
          </section>
          <p className="privacy"><Icon name="shield" size={18} /> Sample accounts only. Demo actions stay in this browser.</p>
          {!ui.persisted && <p className="privacy" role="status">Browser storage is unavailable. Changes last until reload.</p>}
          <section className="examples" aria-labelledby="example-title">
            <div className="section-head"><h2 id="example-title">Try a command</h2></div>
            <div className="example-grid">{presets.map((sample) => <button className="example" type="button" key={sample.id} disabled={!allowNew}
              onClick={() => playExample(sample)}><span className={`example-icon ${sample.id}`}><Icon name={sample.icon} /></span>
              <span><strong>{sample.title}</strong><small>{sample.label}</small></span><Icon name="play" size={16} /></button>)}</div>
          </section>
        </div>
        <Phone pilot={pilot} />
      </div>
      {ui.alerts.length > 0 && <div className="alerts" aria-live="polite">
        {ui.alerts.map(({ id, message }) => <div key={id}><Icon name="bell" /><span>{message.en}<small lang="hi">{message.hi}</small></span>
          <button type="button" onClick={() => pilot.dismissAlert(id)} aria-label="Dismiss reminder alert"><Icon name="close" size={16} /></button></div>)}
      </div>}
      <details className="inspector">
        <summary><span>Inspect a run</span><Icon name="arrow" size={17} /></summary>
        <div className="inspect-grid">
          <div><h3>Interpreted intent</h3><pre>{ui.diagnostic?.intent ? JSON.stringify(ui.diagnostic.intent, null, 2) : "Run a command to see its structured intent."}</pre>
            {ui.diagnostic && <p className="normalized">{ui.diagnostic.corrected ? "Speech correction applied. " : ""}{ui.diagnostic.normalized}</p>}
            {ui.diagnostic?.intent?.confidence === null && <p className="normalized">There is no recognition score for this transcript.</p>}
          </div>
          <div><h3>Safety checks</h3>
            <div className="scenario-list">{scenarios.map((scenario) => <button type="button" key={scenario.title} disabled={!allowNew}
              onClick={() => playExample(scenario)}>{scenario.title}</button>)}</div>
            <h3>Recent actions</h3>
            {ui.data.history.length ? <ol className="history">{ui.data.history.slice(0, 5).map((event) => <li key={event.id}><strong>{event.title}</strong><span>{event.detail}</span></li>)}</ol> : <p className="normalized">Completed demo actions appear here.</p>}
            {ui.data.reminders.length > 0 && <p className="normalized">{ui.data.reminders.length} reminders saved. A visible open tab delivers alerts.</p>}
          </div>
        </div>
      </details>
      <footer>VaniPilot <span>·</span> Browser simulator for the Wispr Flow × Scaler Hackathon</footer>
    </main>
  </>;
}
