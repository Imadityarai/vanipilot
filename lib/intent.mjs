import { currency, localDateKey } from "./scenario.mjs";
import { operations } from "./model-contract.mjs";

const vocabulary = {
  phonepe: "(?:phone|pone|fone|फोन|फ़ोन) ?(?:pe|pay|पे)",
  digilocker: "digi locker|digi loker|deejiloker|deeji loker|डिजी लॉकर|डिजिलॉकर|डिजीलॉकर",
  whatsapp: "whats app|watsapp|व्हाट्सऐप|व्हाट्सएप|व्हाट्सऐप",
  irctc: "i r c t c|आईआरसीटीसी|आई आर सी टी सी",
  autopay: "ऑटोपे|ஆட்டோபே|ఆటోపే|অটোপে|ಆಟೋಪೇ|(?:auto|otto|ऑटो|आटो) ?(?:payments?|pay|पेमेंट(?:्स)?|पेमेन्ट|पे)(?: ?(?:mandate|मैंडेट))?|mandate|मैंडेट|मैंडेट",
  pdf: "pee dee ef|पीडीएफ|पी डी एफ",
  close: "बंद करा|रद्द करा|ரத்து செய்|రద్దు చేయి|বাতিল করো|ರದ್ದು ಮಾಡಿ|(?:band|बंद|बन्द|रोक|rok|कैंसल|कैंसिल|कैंसेल|केन्सल|रद्द|cancel|revoke) (?:kar dijiye ga|kar dijiyega|kar dijiye|kar deejiye|kar dena|kar dein|kar do|karna|kardo|karo|कर दीजिएगा|कर दीजियेगा|कर दीजिए|कर दीजिये|कर दीजे|कर देना|कर दें|कर दे|कर दो|करना|करदो|करो|दीजिए|दीजिये|देना|दें|दो)|cancel|revoke|कैंसल|कैंसिल|कैंसेल|रद्द|turn off|stop",
  send: "send|पाठवा|அனுப்பு|పంపు|পাঠাও|ಕಳುಹಿಸಿ|bhej do|bhej dena|bhejo|bhejo|bhej dijiye|भेज दो|भेजो|भेज दीजिए|share",
  transfer: "transfer|money transfer|send money|पैसे भेज|पैसा भेज|रुपये भेज|रुपए भेज|पैसे ट्रांसफर|பணம் அனுப்பு|డబ్బు పంపు|টাকা পাঠাও|ಹಣ ಕಳುಹಿಸಿ",
  pay: "pay|भरा|செலுத்து|చెల్లించు|পরিশোধ করো|ಪಾವತಿಸಿ|bhar do|bharna|bharo|भर दो|भरना|भर दीजिए|भरो|payment",
  bill: "बिल|बिलों|बिले|बिलं|देयके|பில்|பில்கள்|பில்களைக்|பில்களை|బిల్లు|బిల్లులు|బిల్లులను|বিল|বিলগুলো|বিলগুলি|ಬಿಲ್|ಬಿಲ್‌ಗಳು|ಬಿಲ್‌ಗಳನ್ನು|ಬಿಲ್‌ಗಳ",
  electricity: "वीज|மின்சாரம்|విద్యుత్|বিদ্যুৎ|ವಿದ್ಯುತ್|bijli|बिजली|electric",
  ticket: "तिकीट|டிக்கெட்|టికెట్|টিকিট|ಟಿಕೆಟ್|टिकट|reservation",
  train: "ट्रेन|रेलगाड़ी",
  reminder: "நினைவூட்டு|గుర్తు చేయి|মনে করিয়ে দাও|ನೆನಪಿಸು|reminders|remind me to|remind me|remind|remindar|reemainder|yaad dilana|yaad dilao|yaad dila do|याद दिलाना|याद दिलाओ|याद दिला दो|रिमाइंडर|आठवण करून द्या|आठवण करून दे|आठवण द्या|आठवण",
  daily: "दररोज|தினமும்|ప్రతిరోజు|প্রতিদিন|ಪ್ರತಿದಿನ|roz|रोज़|रोज़|रोज|har din|हर दिन|every day",
  monthly: "har mahine|हर महीने|each month|every month",
  date: "tareekh|tarikh|तारीख|तारीख़",
  morning: "காலை|ఉదయం|সকাল|ಬೆಳಿಗ್ಗೆ|subah|सुबह|सकाळी",
  evening: "மாலை|సాయంత్రం|সন্ধ্যা|ಸಂಜೆ|shaam|शाम|संध्याकाळी",
  night: "raat|रात|रात्री",
  oclock: "baje|बजे|वाजता|o’clock|o'clock",
  money: "rupees|rupee|rupaiye|rupaye|rupay|rupaya|rupiya|रुपए|रूपए|रुपये|रूपये|रुपया|रूपया|रुपैया|inr|rs",
  yes: "haan|han|हाँ|हां|जी हाँ|ji haan|approve|confirm|हो|होय|ஆம்|అవును|হ্যাঁ|ಹೌದು",
  no: "வேண்டாம்|వద్దు|করো না|ಬೇಡ|नको|nahi|nahin|nai|नहीं|नही|मत|mat|don't|dont|do not|never|नाही|இல்லை|కాదు|না|ಇಲ್ಲ",
  ruko: "रुको|रुकिए|रुक जाओ|ruk jao|ruk jao please|wait|pause|abort|थांबा|थांब|நிறுத்து|ఆపు|থামুন|ನಿಲ್ಲಿಸಿ",
};

const numberWords = [
  "zero|shunya|शून्य", "ek|one|एक", "do|two|दो", "teen|three|तीन",
  "char|chaar|four|चार", "panch|paanch|five|पाँच|पांच|पाच", "chhe|che|six|छह|सहा",
  "saat|seven|सात", "aath|eight|आठ", "nau|nine|नौ", "das|ten|दस",
  "gyarah|eleven|ग्यारह", "barah|twelve|बारह",
];
const digits = "०१२३४५६७८९০১২৩৪৫৬৭৮৯੦੧੨੩੪੫੬੭੮੯૦૧૨૩૪૫૬૭૮૯௦௧௨௩௪௫௬௭௮௯౦౧౨౩౪౫౬౭౮౯೦೧೨೩೪೫೬೭೮೯";
const boundary = "(?<![\\p{L}\\p{M}\\p{N}])";
const tail = "(?![\\p{L}\\p{M}\\p{N}])";
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const phrase = (value) => new RegExp(`${boundary}(?:${value})${tail}`, "gu");
const replace = (text, words, replacement) => text.replace(phrase(words), replacement);
const has = (text, words) => phrase(words).test(text);

export function normalize(raw) {
  let text = String(raw).normalize("NFKC").toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\b([ap])\s*\.\s*m\.?(?![a-z])/g, "$1m")
    .replace(new RegExp(`[${digits}]`, "g"), (digit) => String(digits.indexOf(digit) % 10))
    .replace(/(?<=\d),(?=\d)/g, "")
    .replace(/(?<=\d)(?:st|nd|rd|th)(?=\b)/g, "")
    .replace(/(?<=\d)\/[-−](?![\p{L}\p{M}\p{N}])/gu, "")
    .replace(/[।!?;]|[-‑–—](?!\d)/g, " ")
    .replace(/\.(?!\d)/g, " ")
    .replace(/\s+/g, " ").trim();
  // Handle colloquial hundreds before normalizing standalone command words.
  numberWords.forEach((words, number) => {
    text = replace(text, `(?:${words}) (?:sau|hundred|सौ)(?: (?:and )?(ninyanve|ninyanave|ninyanbe|ninyaanve|ninety nine|निन्यानवे|निन्यानबे|निन्यान्वे|\\d{1,2}))?`,
      (_, rest) => String(number * 100 + (rest && /^\d+$/.test(rest) ? Number(rest) : rest ? 99 : 0)));
    text = replace(text, `(?:saade|sadhe|sade|साढ़े|साढ़े) (?:${words})`, `${number}:30`);
    text = replace(text, `(?:${words})(?= (?:baje|tareekh|tarikh|date|oclock|am|pm)\\b| (?:बजे|तारीख|वाजता)(?: |$))`, String(number));
  });
  for (const [canonical, aliases] of Object.entries(vocabulary)) text = replace(text, aliases, canonical);
  return text.replace(/\s+/g, " ").trim();
}

export function isStop(raw) {
  const text = normalize(raw).replace(/,/g, " ").trim();
  return /^(?:please )?(?:ruko|close(?: now)?)(?: please)?$/.test(text);
}

export function mergeTransferFollowUp(previous, current) {
  if (typeof previous !== "string" || typeof current !== "string" || current.length > 120) return null;
  const text = normalize(current);
  if (!/\d/u.test(text) || /\b(?:send|transfer|pay|close|cancel|revoke|stop|share|remind|schedule|book)\b|भेज|भुगतान|रद्द|बंद कर|याद दिला/iu.test(text)) {
    return null;
  }
  return `${previous.trim()} ${current.trim()}`.trim();
}

export function approval(raw) {
  const text = normalize(raw).replace(/,/g, " ").replace(/\s+/g, " ").trim();
  if (isStop(raw) || has(text, "no")) return "reject";
  return /^(?:yes|yes please|yes close|yes send|yes pay|yes do it|yes proceed|yes close it|yes send it|yes pay it|yes cancel it)$/.test(text)
    ? "approve" : "unknown";
}

export function isPendingBillsQuery(raw) {
  const text = normalize(raw);
  if (!has(text, "bill|bills") || has(text, "send|reminder|close") || /^(?:when|why)\b/.test(text)) return false;
  if (has(text, "pay")) {
    return /^(?:what|which) bills? (?:do i (?:still )?need to|are left to) pay$/.test(text);
  }
  return has(text, "pending|unpaid|outstanding|baaki|baki|बाकी|बकाया|पेंडिंग|बाक़ी|थकीत|थकित|நிலுவை|நிலுவையில்|பாக்கி|పెండింగ్|బకాయి|বকেয়া|বকেয়া|ಬಾಕಿ|ಬಾಕಿಯಿರುವ")
    || /\bdue bills?\b|\bbills?(?: are| do i have)? due\b/.test(text);
}

const matched = (rows, text) => rows.filter((row) =>
  [row.name, ...row.aliases].some((alias) => has(text, escape(normalize(alias)))));

function editDistanceAtMostOne(left, right) {
  if (Math.abs(left.length - right.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) { i += 1; j += 1; continue; }
    if (++edits > 1) return false;
    if (left.length > right.length) i += 1;
    else if (right.length > left.length) j += 1;
    else { i += 1; j += 1; }
  }
  return edits + Number(i < left.length || j < right.length) <= 1;
}

function similarBills(text, rows) {
  const ignored = new Set("pay bill bills my the for to in phonepe electricity rupee rupees rs".split(" "));
  const query = [...new Set(text.match(/[\p{L}\p{M}]+/gu) ?? [])]
    .filter((word) => word.length >= 4 && !ignored.has(word));
  const matches = [];
  for (const word of query) {
    const candidates = rows.filter((row) => [row.name, ...(row.aliases ?? [])].some((alias) =>
      (normalize(alias).match(/[\p{L}\p{M}]+/gu) ?? []).some((part) =>
        part.length >= 4 && editDistanceAtMostOne(word, part))));
    if (candidates.length) matches.push({ word, candidates });
  }
  return matches.length === 1 ? matches[0] : null;
}

function options(rows, key, label = (row) => row.name, detail) {
  return rows.map((row) => ({ id: row.id, key, label: label(row), detail: detail?.(row) }));
}

export function resolveChoice(raw, choices) {
  const text = normalize(raw).replace(/,/g, "").trim();
  const number = numberWords.findIndex((words) => new RegExp(`^(?:option |number )?(?:${words})(?: wala)?$`, "u").test(text));
  const numeric = /^(?:option |number )?(\d+)(?: wala)?$/.exec(text);
  const match = choices.filter(({ label }) => {
    const title = normalize(label);
    return title && (has(title, escape(text)) || has(text, escape(title)));
  });
  if (numeric || number >= 0) return choices[(numeric ? Number(numeric[1]) : number) - 1];
  return match.length === 1 ? match[0] : undefined;
}

const tomorrowWords = "tomorrow|kal|कल|उद्या|நாளை|రేపు|আগামীকাল|ನಾಳೆ";
const todayWords = "today|aaj|आज";
const unsupportedRelativeDay = "day after tomorrow|yesterday|parso|परसों|next week|next month"
  + "|(?:next|this|on) (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)"
  + "|(?:in|after) (?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten) (?:days?|weeks?|months?|hours?|minutes?)";

function reminderDate(now, tomorrow) {
  const date = new Date(now);
  if (tomorrow) date.setDate(date.getDate() + 1);
  return localDateKey(date);
}

function parseReminder(text, now) {
  const repeat = has(text, "daily") ? "daily" : has(text, "monthly|date") ? "monthly" : "once";
  const tomorrow = has(text, tomorrowWords);
  if (has(text, unsupportedRelativeDay) || (tomorrow && (repeat !== "once" || has(text, todayWords)))) return null;
  const monthDay = /(?:\bday\s+)?\b(\d{1,2})\s+(?:date|of (?:the )?month)\b|\bday\s+(\d{1,2})\b/.exec(text);
  const clocks = [...text.matchAll(/\b(?:at )?(\d{1,2})(?::(\d{2}))?\s*(am|pm|oclock)\b|\b(\d{1,2}):(\d{2})\b|\bat (\d{1,2})\b(?![:.])/g)];
  if (clocks.length > 1) return null;
  const [clock] = clocks;
  const day = Number(monthDay?.[1] ?? monthDay?.[2]);
  const hour = Number(clock?.[1] ?? clock?.[4] ?? clock?.[6] ?? 9);
  const mins = Number(clock?.[2] ?? clock?.[5] ?? 0);
  const meridiem = clock?.[3] === "am" || clock?.[3] === "pm" ? clock[3] : has(text, "evening|night") ? "pm" : has(text, "morning") ? "am" : "";
  const ambiguousTime = /\bat (?:[1-9]|1[0-2])\b|\b(?:[1-9]|1[0-2])(?::\d{2})?\s*(?:baje|बजे|वाजता)\b/u.test(text)
    && !/\b(?:am|pm)\b|:\d{2}\b/u.test(text) && !has(text, "morning|evening|night");
  if ((!clock && repeat !== "monthly") || ambiguousTime || (repeat === "monthly" && (!day || day > 31))
    || hour > 23 || mins > 59 || (meridiem && (hour === 0 || hour > 12))) return null;
  const minute = (meridiem ? hour % 12 + (meridiem === "pm" ? 12 : 0) : hour) * 60 + mins;
  let title = text;
  if (monthDay) title = title.replace(monthDay[0], " ");
  if (clock) title = title.replace(clock[0], " ");
  title = replace(title, `reminder|daily|monthly|morning|evening|night|oclock|am|pm|${todayWords}|${tomorrowWords}|at|har|हर|lagao|लगाओ|please|to|set|a|on|the|for|ko|को|मला|कृपया`, " ")
    .replace(/^[ ,]+|[ ,]+$/g, "").replace(/\s+/g, " ").replace(/^about\s+/, "").trim();
  if (!title || !/\p{L}/u.test(title) || title.length > 80) return null;
  if (title === "electricity bill") title = "Electricity bill";
  title = title.replace(/\bbp\b/g, "BP");
  const schedule = { title: title[0].toLocaleUpperCase() + title.slice(1), repeat, minute };
  if (repeat === "once") schedule.date = reminderDate(now, tomorrow);
  if (repeat === "monthly") schedule.day = day;
  return schedule;
}

function reminderTimeIsAmbiguous(text) {
  const bareTime = /\bat (?:[1-9]|1[0-2])\b|\b(?:[1-9]|1[0-2])(?::\d{2})?\s*(?:baje|बजे|वाजता)\b/u.test(text);
  return bareTime && !/\b(?:am|pm)\b|:\d{2}\b/u.test(text) && !has(text, "morning|evening|night");
}

export function interpret(raw, data, { confidence = null, previous = null, selected = {}, proposal = null, now = Date.now() } = {}) {
  let text = normalize(raw);
  const correction = /(?:^|[ ,])(?:no[ ,]+no|matlab|sorry|mera matlab|change to|मतलब)[ ,]+/.exec(text);
  const corrected = Boolean(correction);
  if (correction) {
    const before = text.slice(0, correction.index).trim() || previous?.normalized || "";
    const after = text.slice(correction.index + correction[0].length);
    const revisedAmount = /\b\d{1,6}\b/.test(after);
    const revisedMerchant = matched(data.mandates, after).length > 0;
    if (has(before, "autopay") && (revisedAmount || revisedMerchant)) {
      text = `${before.replace(/\b\d{1,6}\b/g, "").replace(/\bwala\b/g, "")} ${after}`;
      for (const record of matched(data.mandates, before)) {
        for (const alias of [record.name, ...record.aliases]) {
          if (!has(after, escape(normalize(alias)))) text = replace(text, escape(normalize(alias)), " ");
        }
      }
    } else {
      text = after;
    }
  }
  text = text.replace(/\s+/g, " ").trim();
  const measured = Number.isFinite(confidence) && confidence > 0 && confidence <= 1 ? confidence : null;
  const base = { normalized: text, corrected };
  const fail = (reason, intent) => ({ ...base, kind: "blocked", reason, intent });
  if (/\[noise\]|\[inaudible\]/i.test(raw) || !/[\p{L}]{2}/u.test(text)) return fail("noise");
  if (!proposal && String(raw).length <= 450 && isPendingBillsQuery(text)) {
    const intent = { goal: "list_pending_bills", apps: ["PhonePe"], entities: {}, schedule: [], risk_level: "low", confidence: measured };
    return measured !== null && measured < 0.75 ? fail("confidence", intent) : { ...base, kind: "lookup", intent };
  }
  if (String(raw).length > 450 || has(text, "no|what if|how do i|should i|kaise|कैसे")) return fail("unsupported");
  const targets = [
    [has(text, "autopay") && has(text, "close"), "revoke_mandate"],
    [has(text, "bill") && has(text, "pay") && !has(text, "reminder"), "pay_bill"],
    [has(text, "transfer") || (has(text, "send") && (/\d/u.test(text) || has(text, "money")))
      || (has(text, "pay") && matched(data.contacts, text).length > 0), "send_money"],
    [has(text, "send") && (has(text, "digilocker|whatsapp|pdf") || matched(data.documents, text).length), "share_document"],
    [has(text, "ticket|train|irctc") && has(text, "close"), "cancel_ticket"],
    [has(text, "reminder"), "add_reminders"],
  ].filter(([present]) => present).map(([, goal]) => goal);
  if (proposal) {
    const evidence = normalize(proposal.evidence ?? "");
    const target = normalize(proposal.target ?? "");
    if (proposal.kind !== "action" || !Object.hasOwn(operations, proposal.operation)
      || !evidence || !has(text, escape(evidence)) || (target && !has(text, escape(target)))
      || /^(?:what (?:is|are)|what's|why|explain|tell me about)\b/i.test(text)
      || targets.some((goal) => goal !== proposal.operation)) return fail("modelAction");
  } else {
    if (targets.length === 0 && has(text, "autopay")) return fail("autopayCommand");
    if (targets.length !== 1) return fail("unsupported");
  }
  const goal = proposal?.operation ?? targets[0];
  const intent = { goal, apps: operations[goal], entities: {}, schedule: [], risk_level: goal === "add_reminders" ? "low" : "high", confidence: measured };
  const result = (kind, extra = {}) => ({ ...base, kind, intent, ...extra });
  if (measured !== null && measured < 0.75) return fail("confidence", intent);
  if (intent.risk_level === "high" && has(text, "aur|and|और|except|instead|then|phir|फिर")) return fail("unsupported", intent);
  const choose = (rows, key, label = (row) => row.name, detail) => {
    const row = rows.find(({ id }) => selected[key] === id) ?? (rows.length === 1 ? rows[0] : null);
    if (row) {
      intent.entities[key] = row.id;
      return null;
    }
    const choices = options(rows, key, label, detail);
    return choices.length ? result("clarify", { choices, field: key }) : fail("missing", intent);
  };
  if (goal === "revoke_mandate") {
    const names = matched(data.mandates, text);
    const amounts = [...new Set((text.match(/\b\d+(?:\.\d+)?\b/g) ?? []).map(Number))];
    const aliases = names.flatMap((row) => [row.name, ...row.aliases]).map(normalize);
    const withoutNames = aliases.length
      ? replace(text, aliases.sort((a, b) => b.length - a.length).map(escape).join("|"), " ")
      : text;
    const actionText = proposal ? replace(withoutNames,
      "disable|end|quit|switch off|automatic|recurring|scheduled|monthly|every month|debit|debits|charge|charges|deduction|renewal|payment|payments|this|that", " ") : withoutNames;
    const leftover = replace(actionText,
      "phonepe|autopay|close|money|mein|main|me|par|pe|ka|ki|ko|ke|wala|wali|wale|mera|meri|mere|please|the|my|on|in|of|for|with|from|subscription|मेरा|मेरी|मेरे|पर|पे|में|मे|का|की|के|को|वाला|वाली|वाले|कृपया", " ")
      .replace(/[\d₹,.\s]/g, "");
    const namesAlternatives = names.length > 1 && /^(?:or|ya|या)$/.test(leftover);
    const verifiedMerchant = proposal && names.length === 1
      && (!proposal.target || matched(names, normalize(proposal.target)).length > 0);
    if (amounts.length > 1 || (leftover && !namesAlternatives && !verifiedMerchant) || (!amounts.length && !names.length)) {
      return fail("autopayTarget", intent);
    }
    const rows = (names.length ? names : data.mandates).filter((row) => !amounts.length || row.amount === amounts[0]);
    const pending = choose(rows, "mandateId", undefined, (row) =>
      `${currency(row.amount)} · ${row.cycle}${row.status === "Revoked" ? " · Already stopped" : ""}`);
    if (pending) return pending;
    const row = rows.find(({ id }) => id === intent.entities.mandateId);
    Object.assign(intent.entities, { provider: row.name, amount: row.amount, cycle: row.cycle });
    if (row.status !== "Active") return fail("autopayInactive", intent);
  }
  if (goal === "pay_bill") {
    const matches = matched(data.bills, text);
    const stated = [...new Set((text.match(/\b\d+(?:\.\d+)?\b/g) ?? []).map(Number))];
    const selectedBill = data.bills.find(({ id }) => id === selected.billId);
    if (!matches.length && !selectedBill) {
      const suggestion = similarBills(text, data.bills.filter(({ status }) => status === "Unpaid"));
      if (suggestion) return result("clarify", {
        choices: options(suggestion.candidates, "billId", undefined, (row) => currency(row.amount)),
        field: "billId",
        unmatched: suggestion.word,
      });
    }
    const candidates = selectedBill ? [selectedBill] : matches;
    const rows = candidates.filter(({ amount, status }) => status === "Unpaid" && (!stated.length || (stated.length === 1 && amount === stated[0])));
    const pending = choose(rows, "billId", undefined, (row) => currency(row.amount));
    if (pending) return pending;
    const row = rows.find(({ id }) => id === intent.entities.billId);
    Object.assign(intent.entities, { provider: row.name, amount: row.amount });
  }
  if (goal === "send_money") {
    const amounts = [...new Set((text.match(/\b\d+(?:\.\d+)?\b/g) ?? []).map(Number))];
    if (amounts.length !== 1 || !Number.isInteger(amounts[0]) || amounts[0] < 1 || amounts[0] > 100000) {
      return fail("transferAmount", intent);
    }
    intent.entities.amount = amounts[0];
    const found = matched(data.contacts, text);
    const recipients = found.length ? found : data.contacts;
    const pending = choose(recipients, "contactId", undefined, () => "Sample PhonePe contact");
    if (pending) return pending;
    const contact = recipients.find(({ id }) => id === intent.entities.contactId);
    Object.assign(intent.entities, { recipient: contact.name });
  }
  if (goal === "share_document") {
    const docs = matched(data.documents, text);
    const contacts = matched(data.contacts, text);
    if (!docs.length) return fail("documentMissing", intent);
    const pendingDocument = choose(docs, "documentId");
    if (pendingDocument) return pendingDocument;
    if (!contacts.length && has(text, "to|with|for|ko|के साथ|को")) return fail("contactMissing", intent);
    const pendingContact = choose(contacts.length ? contacts : data.contacts, "contactId");
    if (pendingContact) return pendingContact;
    const doc = docs.find(({ id }) => id === intent.entities.documentId);
    const contact = (contacts.length ? contacts : data.contacts).find(({ id }) => id === intent.entities.contactId);
    Object.assign(intent.entities, { document: doc.name, attachment: doc.file, recipient: contact.name });
  }
  if (goal === "cancel_ticket") {
    const names = matched(data.tickets, text);
    const pnrs = text.match(/\b\d{10}\b/g) ?? [];
    const rows = (names.length ? names : data.tickets).filter(({ status, pnr }) =>
      status === "Confirmed" && (!pnrs.length || pnrs.includes(pnr)));
    const pending = choose(rows, "ticketId", undefined, (row) => `PNR ${row.pnr}`);
    if (pending) return pending;
    const row = rows.find(({ id }) => id === intent.entities.ticketId);
    Object.assign(intent.entities, { train: row.name, pnr: row.pnr, refund: row.refund });
  }
  if (goal === "add_reminders") {
    const parseSchedules = (input) => input.split(/(?:,|\s+(?:aur|and|और)\s+)/).map((part) => parseReminder(part.trim(), now));
    let items = proposal?.schedules ?? parseSchedules(text);
    if (!proposal && items.some((item) => !item) && text.includes(",")) {
      // Speech recognition also uses commas as pauses within a single request.
      items = parseSchedules(text.replaceAll(",", " "));
    }
    if (!Array.isArray(items) || !items.length || items.length > 5 || items.some((item) => !item)
      || (proposal && items.some(({ title }) => !title || !has(text, escape(normalize(title)))))) {
      return fail(reminderTimeIsAmbiguous(text) ? "scheduleTime" : "schedule", intent);
    }
    if (proposal && has(text, unsupportedRelativeDay)) return fail("schedule", intent);
    if (proposal && has(text, tomorrowWords)) {
      if (has(text, todayWords) || items.length !== 1 || items[0].repeat !== "once") return fail("schedule", intent);
      items = [{ ...items[0], date: reminderDate(now, true) }];
    }
    intent.schedule = items;
  }
  return result("ready");
}
