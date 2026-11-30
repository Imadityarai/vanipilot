import test from "node:test";
import assert from "node:assert/strict";
import { approval, interpret, isStop, mergeTransferFollowUp, resolveChoice } from "../lib/intent.mjs";
import { sampleState, presets, scheduleLabel } from "../lib/scenario.mjs";
import { goalView, observe, planRoute } from "../lib/screens.mjs";
import { applyTransaction, approvalStep, collectDue, nextDue, tapDemoCode } from "../lib/session.mjs";

const time = new Date(2026, 10, 29, 6).getTime();
const interpretPreset = (id, data = sampleState()) => interpret(presets.find((entry) => entry.id === id).text, data);
const pending = (intent) => ({ phase: "confirm", deadline: time + 90000, id: "test", intent });

test("supports Hindi native digits, English commands, Hindi hundreds and non-preset amounts", () => {
  const data = sampleState();
  data.mandates.push({ id: "new", amount: 425, name: "Museum Club", aliases: [], cycle: "Monthly", status: "Active" });
  assert.equal(interpret("फोनपे में १९९ रुपये का ऑटो-पे बंद कर दो।", data).intent.entities.mandateId, "jio");
  assert.equal(interpret("Cancel my 425 rupee AutoPay on PhonePe", data).intent.entities.mandateId, "new");
  assert.equal(interpret("Pone pe mein ek sau ninyanve rupaye ka otto-pay band karo", data).intent.entities.amount, 199);
  assert.equal(interpret("Cancel my Museum Club AutoPay on PhonePe", data).intent.entities.provider, "Museum Club");
});

test("handles AutoPay transcripts with mixed-script payment, currency and cancellation words", () => {
  const data = sampleState();
  for (const transcript of [
    "फोन पे में 199 रुपए का ऑटो पेमेंट बंद कर दो",
    "फ़ोन पे में एक सौ निन्यानबे रुपए का ऑटो पे बंद कर दो",
    "फोनपे में 199 रुपये वाला ऑटो-पे कैंसिल कर दो",
    "PhonePe mein 199 rupees ka auto payment band kar dijiye",
    "फोन पे के 199 रूपये वाले ऑटोपे को बंद कर दें",
    "फोनपे में ₹199/- का ऑटो पे बंद कर दो",
    "फोन पे में १९९ रुपए का ऑटो पे रोक दीजिये",
    "PhonePe par ₹199.00 ka autopay band karo",
  ]) {
    const result = interpret(transcript, data, { confidence: 0.91 });
    assert.equal(result.kind, "ready", transcript);
    assert.equal(result.intent.entities.mandateId, "jio", transcript);
    assert.equal(result.intent.entities.amount, 199, transcript);
  }
  assert.equal(approval("हाँ, बंद कर दीजिये"), "approve");
});

test("requests the action or target when a mic transcript is incomplete", () => {
  const data = sampleState();
  assert.equal(interpret("फोनपे में 199 रुपये वाला ऑटो-पे", data).reason, "autopayCommand");
  assert.equal(interpret("फोनपे का ऑटो-पे बंद करो", data).reason, "autopayTarget");
  assert.equal(interpret("Cancel JioCinema Netflix autopay", data).reason, "autopayTarget");
  assert.equal(interpret("Google Pay par 199 ka autopay band karo", data).reason, "autopayTarget");
  assert.equal(interpret("Cancel the -199 rupee autopay", data).kind, "blocked");
  assert.equal(interpret("PhonePe par 299 ka autopay band karo", data).choices.length, 2);
  data.mandates[1].status = "Revoked";
  const repeated = interpret("PhonePe par 299 ka autopay band karo", data);
  assert.equal(repeated.choices.length, 2);
  assert.equal(interpret(repeated.normalized, data, { selected: { mandateId: "hotstar" } }).reason, "autopayInactive");
});

test("rejects withheld, risky mismatches, multi-goal, low confidence and noisy requests", () => {
  const data = sampleState();
  for (const command of [
    "Do not cancel my 199 autopay", "Cancel the Netflix 199 autopay", "Cancel the JioCinema 299 autopay",
    "Cancel 199 and 299 autopay", "Pay my electricity bill of 500", "Pay my bill",
    "Share my PAN with Alice on WhatsApp", "Cancel PNR 1111111111 in IRCTC",
    "Cancel my 199 autopay and send Aadhaar to Rahul on WhatsApp",
  ]) assert.equal(interpret(command, data).kind, "blocked", command);
  assert.equal(interpret("[noise]", data).reason, "noise");
  assert.equal(interpret(presets[0].text, data, { confidence: 0.72 }).reason, "confidence");
});

test("money transfers resolve one sample contact and require the high-risk demo keypad", () => {
  const data = sampleState();
  const result = interpret("Send 500 rupees to Rahul", data);
  assert.equal(result.kind, "ready");
  assert.equal(result.intent.goal, "send_money");
  assert.deepEqual(result.intent.entities, { amount: 500, contactId: "rahul", recipient: "Rahul" });
  assert.equal(result.intent.risk_level, "high");
  const route = planRoute("home", result.intent, data);
  assert.equal(route.at(-1).next, "transfer:rahul");
  assert.equal(observe("transfer:rahul", data, result.intent).subtitle, "Demo only · no real money will be sent");

  const ambiguous = interpret("Send 500 to any contact", data);
  assert.equal(ambiguous.kind, "clarify");
  assert.deepEqual(ambiguous.choices.map(({ id }) => id), ["rahul", "priya"]);
  const selected = resolveChoice("option two", ambiguous.choices);
  const confirmedTarget = interpret(ambiguous.normalized, data, { selected: { contactId: selected.id } });
  assert.equal(confirmedTarget.intent.entities.recipient, "Priya");

  assert.equal(interpret("Send money to Rahul", data).reason, "transferAmount");
  assert.equal(interpret("Send 100001 rupees to Rahul", data).reason, "transferAmount");
  assert.equal(interpret("Send 500 rupees to Rahul and 300 to Priya", data).kind, "blocked");

  const transaction = { ...pending(result.intent), id: "transfer-test" };
  let approved = approvalStep(transaction, "text", time, "5132");
  assert.equal(applyTransaction(data, approved, goalView(result.intent), time, false).ok, false);
  for (const digit of "5132") approved = tapDemoCode(approved, digit);
  const saved = applyTransaction(data, approved, goalView(result.intent), time, false);
  assert.equal(saved.ok, true);
  assert.equal(saved.view, "transfers");
  assert.deepEqual(saved.data.transfers.map(({ recipient, amount }) => [recipient, amount]), [["Rahul", 500]]);
});

test("a transfer follow-up can supply the missing amount from the immediately previous request", () => {
  const data = sampleState();
  const initial = "Pay to Rahul";
  assert.equal(interpret(initial, data).reason, "transferAmount");
  const combined = mergeTransferFollowUp(initial, "7000 to Rahul");
  assert.equal(interpret(combined, data).intent.entities.amount, 7000);
  assert.equal(interpret(combined, data).intent.entities.recipient, "Rahul");
  assert.equal(mergeTransferFollowUp(initial, "cancel ticket PNR 4829103456"), null);
});

test("applies correction without selecting between same-priced mandates", () => {
  const data = sampleState();
  const result = interpret("PhonePe par 199, nahi nahi, 299 wala autopay band karo.", data);
  assert.equal(result.corrected, true);
  assert.deepEqual(result.choices.map(({ id }) => id), ["hotstar", "zomato"]);
  const selected = resolveChoice("option two", result.choices);
  assert.equal(selected.id, "zomato");
  const choice = interpret(result.normalized, data, { selected: { [selected.key]: selected.id } });
  assert.equal(choice.intent.entities.mandateId, "zomato");
  const followUp = interpret("Nahi nahi, 299 wala", data, { previous: interpretPreset("autopay") });
  assert.equal(followUp.kind, "clarify");
  assert.equal(approval("Haan, band karo"), "approve");
  assert.equal(approval("हाँ, लेकिन नहीं"), "reject");
  assert.equal(approval("yes unless it costs money"), "unknown");
  assert.equal(isStop("रुको"), true);
  assert.equal(isStop("stop now"), true);
  assert.equal(isStop("stop autopay"), false);
});

test("plans from observed controls and forces an export before cross-app preview", () => {
  const data = sampleState();
  const { intent } = interpretPreset("document", data);
  const path = planRoute("chat:rahul", intent, data);
  assert.ok(path.some((step) => step.control === "export"));
  assert.equal(path.at(-1).next, "preview:rahul");
  for (const step of path) {
    const observed = observe(step.view, data, intent);
    assert.ok(step.control === "home" || [observed.back, ...observed.rows].some((control) => control?.id === step.control && control.to === step.next));
  }
  assert.equal(planRoute("unexpected", intent, data), null);
});

test("requires current approved review, exact demo code and a matching mandate for changes", () => {
  const data = sampleState();
  const { intent } = interpretPreset("autopay", data);
  const tx = pending(intent);
  const view = goalView(intent);
  assert.equal(applyTransaction(data, tx, view, time, false).ok, false);
  assert.equal(approvalStep(tx, "mic", tx.deadline, "5132"), null);
  let approved = approvalStep(tx, "mic", time, "5132");
  assert.equal(applyTransaction(data, approved, view, time, false).ok, false);
  approved = tapDemoCode(tapDemoCode(approved, "5"), "0");
  assert.equal(approved.digits, 0);
  for (const digit of "5132") approved = tapDemoCode(approved, digit);
  assert.equal(applyTransaction(data, approved, view, time, true).reason, "offline");
  assert.equal(applyTransaction(data, approved, "home", time, false).reason, "changed");
  const changed = { ...data, mandates: data.mandates.map((row) => row.id === "jio" ? { ...row, amount: 449 } : row) };
  assert.equal(applyTransaction(changed, approved, view, time, false).reason, "changed");
  const result = applyTransaction(data, approved, view, time, false);
  assert.equal(result.ok, true);
  assert.deepEqual(result.data.mandates.map(({ status }) => status), ["Revoked", "Active", "Active"]);
  assert.equal(applyTransaction(result.data, approved, view, time, false).ok, false);
});

test("pending bills questions are read-only and stay distinct from payment requests", () => {
  const data = sampleState();
  for (const phrase of [
    "Pending bills", "Can you list me all the pending bills?", "Can you list my unpaid bills?", "Which bills are outstanding?",
    "Which bills do I still need to pay?", "Do I have any bills due?", "Mere kaun se bill baaki hain?",
    "मेरे कौन से बिल बाकी हैं?", "बकाया बिलों की सूची दिखाओ",
  ]) {
    const result = interpret(phrase, data);
    assert.equal(result.kind, "lookup", phrase);
    assert.equal(result.intent.goal, "list_pending_bills");
  }
  assert.equal(interpret("Pay my pending electricity bill", data).intent.goal, "pay_bill");
  assert.notEqual(interpret("When is my electricity bill due?", data).kind, "lookup");
  assert.equal(interpret("Pending bills", data, { confidence: 0.6 }).reason, "confidence");
});

test("pending bills view lists every unpaid provider, totals their amounts, and handles an empty list", () => {
  const data = sampleState();
  data.bills.push(
    { id: "unpaid", name: "Water provider", amount: 220, status: "Unpaid" },
    { id: "paid", name: "Paid provider", amount: 300, status: "Paid" },
  );
  const view = observe("pending-bills", data);
  assert.deepEqual(view.rows.map(({ id, detail }) => [id, detail]), [["bses", "₹1,420"], ["unpaid", "₹220"]]);
  assert.equal(view.subtitle, "₹1,640 total due");
  assert.ok(view.rows.every(({ to }) => !to));
  assert.equal(data.history.length, 0);
  const empty = observe("pending-bills", { ...data, bills: data.bills.filter(({ status }) => status === "Paid") });
  assert.deepEqual(empty.rows, []);
  assert.equal(empty.emptyMessage, "No pending bills.");
});

test("a misspelled bill provider gets similar unpaid choices before payment", () => {
  const data = sampleState();
  const suggestion = interpret("Pay bill for BSCs", data);
  assert.equal(suggestion.kind, "clarify");
  assert.equal(suggestion.unmatched, "bscs");
  assert.deepEqual(suggestion.choices.map(({ label, detail }) => [label, detail]), [
    ["BSES Rajdhani Power", "₹1,420"],
  ]);
  const choice = resolveChoice("option one", suggestion.choices);
  const selected = interpret(suggestion.normalized, data, { selected: { billId: choice.id } });
  assert.equal(selected.kind, "ready");
  assert.equal(selected.intent.entities.billId, "bses");
  assert.equal(selected.intent.entities.amount, 1420);
  assert.equal(interpret("Pay bill for Xyzq", data).reason, "missing");
});

test("bill, ticket and document actions update only the identified target", () => {
  for (const [id, authenticate, verify] of [
    ["bill", (approved) => [..."1234"].reduce(tapDemoCode, approved), (next) => next.bills[0].status === "Paid"],
    ["travel", (approved) => approved, (next) => next.tickets[0].status === "Cancelled" && next.tickets[1].status === "Confirmed"],
    ["document", (approved) => approved, (next) => next.messages[0].contactId === "rahul" && next.messages[0].file === "aadhaar-sample.pdf"],
  ]) {
    const data = sampleState();
    const { intent } = interpretPreset(id, data);
    const tx = pending(intent);
    assert.equal(applyTransaction(data, tx, goalView(intent), time, false).ok, false);
    const result = applyTransaction(data, authenticate(approvalStep(tx, "sample", time, "1234")), goalView(intent), time, false);
    assert.ok(result.ok && verify(result.data), id);
  }
});

test("compound reminders run offline, advance once per due time and skip absent monthly dates", () => {
  const data = sampleState();
  const { intent } = interpretPreset("reminder", data);
  assert.equal(intent.schedule.length, 2);
  assert.deepEqual(intent.schedule.map(({ repeat, minute, day }) => [repeat, minute, day]), [["daily", 510, undefined], ["monthly", 540, 5]]);
  const result = applyTransaction(data, { ...pending(intent), phase: "acting" }, "reminders", time, true);
  assert.equal(result.ok, true);
  const due = result.data.reminders[0].next;
  assert.equal(collectDue(result.data, due - 1).due.length, 0);
  const collected = collectDue(result.data, due);
  assert.equal(collected.due.length, 1);
  assert.equal(collectDue(collected.data, due).due.length, 0);
  const next = new Date(nextDue({ repeat: "monthly", minute: 510, day: 31 }, new Date(2027, 1, 1).getTime()));
  assert.equal(next.getMonth(), 2);
  assert.equal(next.getDate(), 31);
});

test("tomorrow's reminder uses the next local date, persists once, and fires only at its scheduled time", () => {
  const data = sampleState();
  const now = new Date(2026, 10, 30, 23, 59, 30).getTime();
  const mic = "Set a reminder. Tomorrow about taking medicine. 6:00 AM.";
  const { kind, intent } = interpret(mic, data, { now, confidence: 0.95 });
  assert.equal(kind, "ready");
  assert.deepEqual(intent.schedule, [{ title: "Taking medicine", repeat: "once", minute: 360, date: "2026-12-01" }]);
  assert.equal(scheduleLabel(intent.schedule[0], new Date(now)), "Tomorrow at 6:00 AM");
  const dotted = interpret("Set a reminder, tomorrow, about taking medicine, 6:00 a.m.", data, { now });
  assert.deepEqual(dotted.intent.schedule, intent.schedule);
  const due = new Date(2026, 11, 1, 6).getTime();
  const saved = applyTransaction(data, { id: "medicine", phase: "acting", intent }, "reminders", new Date(2026, 11, 1, 0, 1).getTime(), true);
  assert.equal(saved.ok, true);
  assert.equal(saved.data.reminders[0].next, due);
  assert.equal(collectDue(saved.data, due - 1).due.length, 0);
  const fired = collectDue(saved.data, due);
  assert.equal(fired.due[0].title, "Taking medicine");
  assert.equal(fired.data.reminders[0].next, null);
  assert.equal(collectDue(fired.data, due + 24 * 60 * 60 * 1000).due.length, 0);
});

test("one-time reminders with the same title and time can be saved on different dates", () => {
  const data = sampleState();
  const now = new Date(2026, 10, 30, 5).getTime();
  const add = (current, id, utterance) => {
    const { intent } = interpret(utterance, current, { now });
    return applyTransaction(current, { id, phase: "acting", intent }, "reminders", now, true).data;
  };
  const today = add(data, "today", "Remind me to take medicine today at 6 AM.");
  const both = add(today, "tomorrow", "Remind me to take medicine tomorrow at 6 AM.");
  const duplicate = add(both, "repeat", "Remind me to take medicine tomorrow at 6 AM.");
  assert.deepEqual(duplicate.reminders.map(({ date }) => date), ["2026-12-01", "2026-11-30"]);
  assert.equal(interpret("Remind me to take medicine day after tomorrow at 6 AM.", data, { now }).reason, "schedule");
  assert.equal(interpret("Remind me to take medicine in two days at 6 AM.", data, { now }).reason, "schedule");
});

test("reminders require clear timing and preserve daily recurrence", () => {
  const data = sampleState();
  const now = new Date(2026, 10, 30, 5).getTime();
  assert.equal(interpret("Remind me to call Mom at 7.", data, { now }).reason, "scheduleTime");
  assert.equal(interpret("Remind me to call Mom every day.", data, { now }).reason, "schedule");
  const scheduled = interpret("Remind me to call Mom every day at 7 PM.", data, { now });
  assert.equal(scheduled.kind, "ready");
  assert.deepEqual(scheduled.intent.schedule, [{ title: "Call mom", repeat: "daily", minute: 1140 }]);
});
