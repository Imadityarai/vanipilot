import { currency, sampleState, scheduleLabel } from "./scenario.mjs";
import { actionControl, goalView, observe } from "./screens.mjs";

export const caption = (en, hi, roman) => ({ en, hi, roman });
export const welcome = caption("Press the mic and say what you want to do.", "माइक दबाकर बताइए कि क्या करना है।", "Mic dabakar bataiye ki kya karna hai.");

export const notice = {
  noise: caption("I didn’t catch that. Move closer and try again.", "आवाज़ साफ़ नहीं आई। थोड़ा पास आकर फिर बोलिए।", "Awaaz saaf nahi aayi. Paas aakar phir boliye."),
  confidence: caption("I’m unsure what I heard. Please repeat it.", "मुझे ठीक से समझ नहीं आया। फिर से बोलिए।", "Mujhe theek se samajh nahi aaya. Phir se boliye."),
  unsupported: caption("I’m not authorized to perform that task. I can help with supported VaniPilot demo tasks.", "मुझे यह काम करने की अनुमति नहीं है। मैं VaniPilot के समर्थित डेमो कामों में मदद कर सकता हूँ।", "Mujhe yeh kaam karne ki anumati nahi hai. Main VaniPilot ke supported demo kaamon mein madad kar sakta hoon."),
  autopayCommand: caption("To stop an AutoPay, say its amount or merchant and ask me to stop it.", "ऑटोपे की रकम या नाम बताकर कहिए कि उसे बंद करना है।", "AutoPay ki rakam ya naam batakar kahiye ki use band karna hai."),
  autopayTarget: caption("I couldn’t identify the AutoPay. Say one amount or the merchant name.", "कौन सा ऑटोपे? एक रकम या कंपनी का नाम बताइए।", "Kaun sa AutoPay? Ek rakam ya company ka naam bataiye."),
  autopayInactive: caption("That AutoPay is already stopped. No changes were made.", "वह ऑटोपे पहले से बंद है। कोई बदलाव नहीं हुआ।", "Woh AutoPay pehle se band hai. Koi badlav nahi hua."),
  transferAmount: caption("Which whole-rupee amount should I send? Say an amount from 1 to 100,000.", "कितनी पूरी रकम भेजनी है? 1 से 1,00,000 रुपये तक बताइए।", "Kitni poori rakam bhejni hai? 1 se 1,00,000 rupaye tak bataiye."),
  modelAction: caption("I couldn’t verify the proposed action. Please name the task and its target.", "काम की पुष्टि नहीं हो सकी। काम और उसका नाम फिर बताइए।", "Kaam ki pushti nahi ho saki. Kaam aur uska naam phir bataiye."),
  modelUnavailable: caption("The language model is unavailable. Try again or use one of the offline examples.", "भाषा मॉडल उपलब्ध नहीं है। फिर कोशिश करें या नीचे एक उदाहरण चुनें।", "Model uplabdh nahi hai. Phir koshish karein ya ek misaal chunein."),
  modelLocked: caption("Open Settings to enter your assistant access code.", "सेटिंग्स में असिस्टेंट का एक्सेस कोड डालिए।", "Settings mein assistant ka access code daaliye."),
  modelBusy: caption("The assistant is busy. Please try again in a moment.", "असिस्टेंट व्यस्त है। थोड़ी देर में फिर कोशिश करें।", "Assistant vyast hai. Thodi der mein phir koshish karein."),
  credential: caption("Remove passwords, PINs and identity numbers before sending your request.", "अपना अनुरोध भेजने से पहले पासवर्ड, पिन और पहचान नंबर हटा दें।", "Request bhejne se pehle password, PIN aur ID number hata dein."),
  reminderReview: caption("Review the suggested schedule, then save or cancel it.", "समय देखिए, फिर रिमाइंडर सेव या रद्द करें।", "Samay dekhiye, phir reminder save ya radd karein."),
  missing: caption("I couldn’t find that match in the demo phone.", "डेमो फ़ोन में वह जानकारी नहीं मिली।", "Demo phone mein woh jaankari nahi mili."),
  documentMissing: caption("Which sample DigiLocker document do you mean? I can only use documents shown in the demo.", "डेमो में कौन-सा DigiLocker दस्तावेज़ चाहिए? मैं सिर्फ़ नमूना दस्तावेज़ इस्तेमाल कर सकता हूँ।", "Demo mein kaunsa DigiLocker document chahiye? Main sirf sample document istemal kar sakta hoon."),
  contactMissing: caption("I couldn’t match that recipient to a sample WhatsApp contact. No document was shared.", "वह नाम डेमो WhatsApp संपर्कों में नहीं मिला। कोई दस्तावेज़ साझा नहीं हुआ।", "Woh naam demo WhatsApp contacts mein nahi mila. Koi document share nahi hua."),
  schedule: caption("I can set reminders, but I couldn’t understand that schedule. Try a clear time and day, such as tomorrow at 6 AM.", "मैं रिमाइंडर लगा सकता हूँ, लेकिन समय या तारीख़ समझ नहीं आई। साफ़-साफ़ बताइए, जैसे कल सुबह 6 बजे।", "Main reminder laga sakta hoon, lekin samay ya tareekh samajh nahi aayi. Saaf batayein, jaise kal subah 6 baje."),
  scheduleTime: caption("What time should I use? Include AM or PM, or say morning or evening.", "किस समय याद दिलाऊँ? सुबह या शाम, अथवा AM या PM बताइए।", "Kis samay yaad dilaoon? Subah ya shaam, ya AM ya PM bataiye."),
  offline: caption("The demo connection is offline. No changes were made.", "कनेक्शन बंद है। कोई बदलाव नहीं हुआ।", "Connection band hai. Koi badlav nahi hua."),
  changed: caption("The demo phone changed. Please start the task again.", "डेमो फ़ोन बदल गया। कृपया फिर से शुरू करें।", "Demo phone badal gaya. Phir se shuru karein."),
  stopped: caption("Stopped. No pending change was made.", "रुक गया। लंबित काम में कोई बदलाव नहीं हुआ।", "Ruk gaya. Pending kaam mein koi badlav nahi hua."),
  expired: caption("Approval expired. Please start the task again.", "मंज़ूरी का समय खत्म हो गया। फिर से शुरू करें।", "Manzoori ka samay khatam. Phir se shuru karein."),
  approveAgain: caption("Please say yes or no to the action shown.", "दिखाए गए काम के लिए हाँ या नहीं बोलिए।", "Dikhaye gaye kaam ke liye haan ya nahi boliye."),
  chooseAgain: caption("I still have more than one match. Please choose one of the options shown.", "एक से ज़्यादा विकल्प मिले हैं। दिखाए गए विकल्पों में से एक चुनिए।", "Ek se zyada vikalp mile hain. Dikhaye gaye vikalpon mein se ek chuniye."),
  keypad: caption("Enter only the displayed demo code using the keypad.", "कीपैड पर सिर्फ़ दिखाया गया डेमो कोड डालिए।", "Keypad par sirf dikhaya gaya demo code daaliye."),
  manual: caption("Tap the final demo action to finish.", "पूरा करने के लिए आखिरी डेमो बटन दबाइए।", "Poora karne ke liye aakhiri demo button dabaiye."),
};

export const authMode = {
  revoke_mandate: "keypad",
  pay_bill: "keypad",
  send_money: "keypad",
  share_document: "manual",
  cancel_ticket: "manual",
};

export function taskSummary({ goal, entities: e }) {
  switch (goal) {
    case "revoke_mandate":
      return {
        title: "Stop this AutoPay?",
        detail: `${e.provider} · ${currency(e.amount)} · ${e.cycle}`,
        prompt: caption(`Stop the ${e.amount} rupee ${e.provider} AutoPay?`, `${e.provider} का ${e.amount} रुपये वाला ऑटोपे बंद कर दूँ?`, `${e.provider} ka ${e.amount} rupaye wala AutoPay band kar doon?`),
        done: caption(`Demo AutoPay stopped for ${e.provider}.`, `${e.provider} का डेमो ऑटोपे बंद हो गया।`, `${e.provider} ka demo AutoPay band ho gaya.`),
      };
    case "pay_bill":
      return {
        title: "Pay this bill?",
        detail: `${e.provider} · ${currency(e.amount)}`,
        prompt: caption(`Pay the ${e.amount} rupee electricity bill to ${e.provider}?`, `${e.provider} के बिजली बिल में ${e.amount} रुपये भर दूँ?`, `${e.provider} ke bijli bill mein ${e.amount} rupaye bhar doon?`),
        done: caption("Demo electricity bill marked paid.", "डेमो बिजली बिल का भुगतान दर्ज हो गया।", "Demo bijli bill ka bhugtaan darj ho gaya."),
      };
    case "send_money":
      return {
        title: "Send demo money?",
        detail: `${currency(e.amount)} · To ${e.recipient} · SIMULATION ONLY`,
        prompt: caption(`Send ${e.amount} rupees to ${e.recipient} in the demo? No real money will be sent.`, `डेमो में ${e.recipient} को ${e.amount} रुपये भेजूँ? असली पैसे नहीं भेजे जाएँगे।`, `Demo mein ${e.recipient} ko ${e.amount} rupaye bhejoon? Asli paise nahi bheje jayenge.`),
        done: caption(`Demo transfer of ${e.amount} rupees to ${e.recipient} recorded. No real money was sent.`, `${e.recipient} को ${e.amount} रुपये का डेमो ट्रांसफर दर्ज हुआ। असली पैसे नहीं भेजे गए।`, `${e.recipient} ko ${e.amount} rupaye ka demo transfer darj hua. Asli paise nahi bheje gaye.`),
      };
    case "share_document":
      return {
        title: "Send this PDF?",
        detail: `${e.document} · To ${e.recipient}`,
        prompt: caption(`Send the sample ${e.document} PDF to ${e.recipient}?`, `क्या मैं ${e.recipient} को ${e.document} की नमूना PDF भेज दूँ?`, `Kya main ${e.recipient} ko ${e.document} ki sample PDF bhej doon?`),
        done: caption(`Sample PDF added to ${e.recipient}’s demo chat.`, `नमूना PDF ${e.recipient} की डेमो चैट में भेज दी गई।`, `Sample PDF ${e.recipient} ki demo chat mein bhej di.`),
      };
    case "cancel_ticket":
      return {
        title: "Cancel this ticket?",
        detail: `${e.train} · PNR ${e.pnr} · ${currency(e.refund)} sample refund`,
        prompt: caption(`Cancel the demo ticket for ${e.train}, PNR ${e.pnr}?`, `${e.train} का डेमो टिकट रद्द कर दूँ? PNR ${e.pnr}।`, `${e.train} ka demo ticket radd kar doon? PNR ${e.pnr}.`),
        done: caption("Demo ticket cancelled.", "डेमो टिकट रद्द हो गया।", "Demo ticket radd ho gaya."),
      };
    default:
      return null;
  }
}

export function nextDue(schedule, after) {
  const candidate = schedule.repeat === "once" && schedule.date
    ? new Date(`${schedule.date}T00:00:00`) : new Date(after);
  candidate.setHours(Math.floor(schedule.minute / 60), schedule.minute % 60, 0, 0);
  if (schedule.repeat === "once") return candidate.getTime() > after ? candidate.getTime() : null;
  if (schedule.repeat === "daily") {
    if (candidate.getTime() <= after) candidate.setDate(candidate.getDate() + 1);
    return candidate.getTime();
  }
  // Days 29–31 are skipped in months without that date.
  candidate.setDate(1);
  for (let count = 0; count < 13; count += 1) {
    const possible = new Date(candidate);
    possible.setDate(schedule.day);
    if (possible.getMonth() === candidate.getMonth() && possible.getTime() > after) return possible.getTime();
    candidate.setMonth(candidate.getMonth() + 1);
  }
  return null;
}

export function reminderCaption(title) {
  return caption(`Reminder: ${title}.`, `याद दिलाना है। ${title}।`, `Yaad dilana hai. ${title}.`);
}

export function collectDue(data, now) {
  const due = data.reminders.filter((row) => row.next !== null && row.next <= now);
  if (!due.length) return { data, due };
  const ids = new Set(due.map(({ id }) => id));
  return {
    due,
    data: { ...data, reminders: data.reminders.map((row) => ids.has(row.id)
      ? { ...row, next: row.repeat === "once" ? null : nextDue(row, now), last: now } : row) },
  };
}

export function approvalStep(transaction, origin, now, code) {
  if (transaction.phase !== "confirm" || now >= transaction.deadline) return null;
  const phase = authMode[transaction.intent.goal];
  if (!phase) return null;
  return { ...transaction, phase, approval: origin, code: phase === "keypad" ? code : null, digits: 0 };
}

export function tapDemoCode(transaction, digit) {
  if (transaction.phase !== "keypad" || !/^\d$/.test(digit) || transaction.digits >= transaction.code.length) return transaction;
  if (digit !== transaction.code[transaction.digits]) return { ...transaction, digits: 0, wrongCode: true };
  return { ...transaction, digits: transaction.digits + 1, wrongCode: false };
}

export function applyTransaction(data, transaction, view, now, offline) {
  const { intent, id, phase, approval, deadline } = transaction;
  const blocked = (reason) => ({ ok: false, reason, data });
  if (data.history.some((entry) => entry.id === id)) return blocked("changed");
  if (view !== goalView(intent)) return blocked("changed");
  const { goal, entities: e } = intent;
  let next;
  let detail;
  let response;
  if (goal === "add_reminders" && phase === "acting") {
    const entries = intent.schedule.map((row, index) => ({ ...row, id: `${id}-${index}`, next: nextDue(row, now) }));
    if (entries.some((row) => row.next === null)) return blocked("schedule");
    const key = ({ title, repeat, minute, day, next }) =>
      JSON.stringify([title.toLowerCase(), repeat, repeat === "once" ? next : minute, day]);
    const existing = new Set(data.reminders.filter(({ next }) => next !== null).map(key));
    const added = entries.filter((row) => {
      const identifier = key(row);
      if (existing.has(identifier)) return false;
      existing.add(identifier);
      return true;
    });
    if (data.reminders.length + added.length > 100) return blocked("schedule");
    next = { ...data, reminders: [...added, ...data.reminders] };
    detail = entries.map((row) => `${row.title} · ${scheduleLabel(row, new Date(now))}`).join(" / ");
    response = added.length
      ? caption(`Saved ${added.length} ${added.length === 1 ? "reminder" : "reminders"} on this device.`, `${added.length} रिमाइंडर इस डिवाइस में सेव हो गए।`, `${added.length} reminder is device par save ho gaye.`)
      : caption("Those reminders are already saved.", "ये रिमाइंडर पहले से सेव हैं।", "Yeh reminders pehle se save hain.");
  } else {
    if (offline) return blocked("offline");
    if (now >= deadline) return blocked("expired");
    if (!["mic", "text", "sample", "accessibility"].includes(approval) || phase !== authMode[goal]) return blocked("changed");
    if (phase === "keypad" && (!/^\d{4}$/.test(transaction.code) || transaction.digits !== 4)) return blocked("changed");
    if (!observe(view, data, intent)?.rows.some(({ id: control }) => control === actionControl[goal])) return blocked("changed");
    const summary = taskSummary(intent);
    detail = summary.detail;
    response = summary.done;
    switch (goal) {
      case "revoke_mandate":
        if (!data.mandates.some((row) => row.id === e.mandateId && row.amount === e.amount && row.name === e.provider && row.cycle === e.cycle)) return blocked("changed");
        next = { ...data, mandates: data.mandates.map((row) => row.id === e.mandateId ? { ...row, status: "Revoked" } : row) };
        break;
      case "pay_bill":
        if (!data.bills.some((row) => row.id === e.billId && row.amount === e.amount && row.name === e.provider)) return blocked("changed");
        next = { ...data, bills: data.bills.map((row) => row.id === e.billId ? { ...row, status: "Paid" } : row) };
        break;
      case "send_money":
        if (!Number.isInteger(e.amount) || e.amount < 1 || e.amount > 100000
          || !data.contacts.some((row) => row.id === e.contactId && row.name === e.recipient)) return blocked("changed");
        next = { ...data, transfers: [...(data.transfers ?? []), {
          id, contactId: e.contactId, recipient: e.recipient, amount: e.amount, time: now,
        }] };
        break;
      case "share_document":
        if (!data.documents.some((row) => row.id === e.documentId && row.file === e.attachment && row.name === e.document)
          || !data.contacts.some((row) => row.id === e.contactId && row.name === e.recipient)) return blocked("changed");
        next = { ...data, messages: [...data.messages, { id, contactId: e.contactId, file: e.attachment, time: now }] };
        break;
      case "cancel_ticket":
        if (!data.tickets.some((row) => row.id === e.ticketId && row.pnr === e.pnr && row.refund === e.refund && row.name === e.train)) return blocked("changed");
        next = { ...data, tickets: data.tickets.map((row) => row.id === e.ticketId ? { ...row, status: "Cancelled" } : row) };
        break;
      default:
        return blocked("changed");
    }
  }
  const history = [{ id, title: response.en, detail, time: now }, ...next.history].slice(0, 30);
  const resultView = goal === "share_document" ? `chat:${e.contactId}` : goal === "send_money" ? "transfers" : view;
  return { ok: true, data: { ...next, history }, response, view: resultView };
}

const storageKey = "vanipilot-demo-v2";
export { storageKey };

export function readDemo() {
  const store = sampleState();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    const required = Object.keys(store).filter((key) => key !== "transfers");
    return required.every((key) => Array.isArray(saved?.[key]))
      ? { ...store, ...saved, transfers: Array.isArray(saved.transfers) ? saved.transfers : [] }
      : store;
  } catch {
    return store;
  }
}

export function saveDemo(data) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
