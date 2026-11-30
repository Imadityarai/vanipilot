import { currency } from "./scenario.mjs";

// Each column describes one read-only question family. The same index is
// used for matching across languages and formatting in the reply language.
const catalogs = {
  en: ["Which bills are outstanding|show unpaid bills|what do I still owe|what bills are left to pay", "Which bills have I already paid|show paid bills|list settled bills", "Which reminders are scheduled|list my reminders|show upcoming reminders", "Which subscriptions are active|show active autopays|list recurring payments|list all pending autopays|show every active auto pay|which autopay mandates are active", "Which documents are available|show my documents|list saved documents|what documents are in DigiLocker|list all documents present in DigiLocker|show every document present in DigiLocker", "Which tickets are booked|show my train tickets|list confirmed bookings", "List contacts on WhatsApp|show all WhatsApp contacts|who are my WhatsApp contacts|list my WhatsApp chats|list all contacts on WhatsApp"],
  hi: ["कौन से बिल बाकी हैं|बकाया बिल दिखाओ|mere baki bill dikhao", "भरे हुए बिल दिखाओ|kaun se bill bhar diye", "मेरे रिमाइंडर दिखाओ|mere reminder dikhao", "चालू ऑटोपे दिखाओ|active autopay dikhao|saare pending autopay dikhao", "मेरे दस्तावेज दिखाओ|mere documents dikhao|DigiLocker ke sabhi documents dikhao", "मेरे बुक किए टिकट दिखाओ|mere booked ticket dikhao", "WhatsApp ke contacts dikhao|WhatsApp par sabhi contacts dikhao"],
  mr: ["कोणती बिले बाकी आहेत|थकीत बिले दाखवा", "भरलेली बिले दाखवा", "माझ्या आठवणी दाखवा", "सक्रिय ऑटोपे दाखवा", "माझी कागदपत्रे दाखवा", "माझी बुक केलेली तिकिटे दाखवा"],
  ta: ["நிலுவையில் உள்ள பில்கள் எவை", "செலுத்திய பில்களைக் காட்டு", "எனது நினைவூட்டல்களைக் காட்டு", "செயலில் உள்ள சந்தாக்களைக் காட்டு", "எனது ஆவணங்களைக் காட்டு", "முன்பதிவு செய்த ரயில் டிக்கெட்டுகளைக் காட்டு"],
  te: ["బకాయి బిల్లులు చూపించు", "చెల్లించిన బిల్లులు చూపించు", "నా రిమైండర్లు చూపించు", "క్రియాశీల ఆటోపేలు చూపించు", "నా పత్రాలు చూపించు", "బుక్ చేసిన రైలు టికెట్లు చూపించు"],
  bn: ["আমার বকেয়া বিল দেখাও", "পরিশোধ করা বিল দেখাও", "আমার রিমাইন্ডার দেখাও", "সক্রিয় সাবস্ক্রিপশন দেখাও", "আমার নথিগুলি দেখাও", "বুক করা ট্রেনের টিকিট দেখাও"],
  kn: ["ಬಾಕಿ ಇರುವ ಬಿಲ್‌ಗಳನ್ನು ತೋರಿಸಿ", "ಪಾವತಿಸಿದ ಬಿಲ್‌ಗಳನ್ನು ತೋರಿಸಿ", "ನನ್ನ ಜ್ಞಾಪನೆಗಳನ್ನು ತೋರಿಸಿ", "ಸಕ್ರಿಯ ಚಂದಾದಾರಿಕೆಗಳನ್ನು ತೋರಿಸಿ", "ನನ್ನ ದಾಖಲೆಗಳನ್ನು ತೋರಿಸಿ", "ಬುಕ್ ಮಾಡಿದ ರೈಲು ಟಿಕೆಟ್‌ಗಳನ್ನು ತೋರಿಸಿ"],
};
const labels = {
  en: ["Pending bills", "Paid bills", "Upcoming reminders", "Active AutoPays", "Documents", "Booked tickets", "WhatsApp contacts", "None"],
  hi: ["बकाया बिल", "भरे हुए बिल", "आने वाले रिमाइंडर", "सक्रिय ऑटोपे", "दस्तावेज", "बुक किए टिकट", "WhatsApp संपर्क", "कोई नहीं"],
  mr: ["बाकी बिले", "भरलेली बिले", "आगामी आठवणी", "सक्रिय ऑटोपे", "कागदपत्रे", "आरक्षित तिकिटे", "WhatsApp संपर्क", "एकही नाही"],
  ta: ["நிலுவை பில்கள்", "செலுத்திய பில்கள்", "நினைவூட்டல்கள்", "செயலில் உள்ள சந்தாக்கள்", "ஆவணங்கள்", "முன்பதிவுகள்", "WhatsApp தொடர்புகள்", "எதுவும் இல்லை"],
  te: ["బకాయి బిల్లులు", "చెల్లించిన బిల్లులు", "రిమైండర్లు", "క్రియాశీల చందాలు", "పత్రాలు", "బుక్ చేసిన టికెట్లు", "WhatsApp పరిచయాలు", "ఏవీ లేవు"],
  bn: ["বকেয়া বিল", "পরিশোধিত বিল", "রিমাইন্ডার", "সক্রিয় সাবস্ক্রিপশন", "নথি", "বুক করা টিকিট", "WhatsApp পরিচিতি", "কিছু নেই"],
  kn: ["ಬಾಕಿ ಬಿಲ್‌ಗಳು", "ಪಾವತಿಸಿದ ಬಿಲ್‌ಗಳು", "ಜ್ಞಾಪನೆಗಳು", "ಸಕ್ರಿಯ ಚಂದಾದಾರಿಕೆಗಳು", "ದಾಖಲೆಗಳು", "ಕಾಯ್ದಿರಿಸಿದ ಟಿಕೆಟ್‌ಗಳು", "WhatsApp ಸಂಪರ್ಕಗಳು", "ಯಾವುದೂ ಇಲ್ಲ"],
};
const tokens = text => new Set(text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []);
const examples = Object.values(catalogs).flatMap(groups => groups.flatMap((phrases, topic) =>
  phrases.split("|").map(phrase => ({ topic, words: tokens(phrase) }))));
const frequency = new Map();
for (const { words } of examples) for (const word of words) frequency.set(word, (frequency.get(word) || 0) + 1);
const weight = word => (1 + Math.log((examples.length + 1) / (1 + (frequency.get(word) || 0)))) ** 2;
const norm = words => Math.sqrt([...words].reduce((sum, word) => sum + weight(word), 0));
for (const example of examples) example.norm = norm(example.words);

function directListTopic(text) {
  const query = text.normalize("NFKC").toLowerCase();
  const has = (pattern) => pattern.test(query);
  if (has(/\b(?:cancel|stop|revoke|disable|turn off|pay|send|share|delete)\b/u)) return null;
  const listRequest = has(/\b(?:list|show|display|view|find|check|see|give|all|every|everything)\b/u);
  const collectionQuestion = has(/\b(?:what|which|who|tell)\b/u);
  const bills = has(/\b(?:bill|bills)\b/u);
  if (bills && has(/\b(?:pending|unpaid|outstanding|due|owe)\b/u)) return 0;
  if (bills && has(/\b(?:paid|settled|cleared)\b/u)) return 1;
  const stateQualifier = has(/\b(?:active|pending|current|recurring|available|upcoming|scheduled|booked|confirmed)\b/u);
  if ((listRequest || stateQualifier || (collectionQuestion && has(/\bautopays\b/u)))
    && has(/\b(?:autopays?|auto[ -]?pay(?:ments?|s)?|mandates?|subscriptions?)\b/u)) return 3;
  const digiLockerList = has(/\bdigilocker\b/u)
    && (has(/\b(?:documents|files|papers)\b/u) || has(/\beverything\b/u));
  if ((listRequest || digiLockerList) && (has(/\b(?:documents?|files?|papers?)\b/u) || has(/\beverything\b/u))) return 4;
  if ((listRequest || stateQualifier || (collectionQuestion && has(/\breminders\b/u))) && has(/\b(?:reminders?|alerts?)\b/u)) return 2;
  if ((listRequest || stateQualifier || (collectionQuestion && has(/\b(?:tickets|bookings|reservations)\b/u)))
    && has(/\b(?:tickets?|bookings?|reservations?)\b/u)) return 5;
  if ((listRequest || collectionQuestion) && has(/\bwhats ?app\b/u) && has(/\b(?:contacts?|chats?)\b/u)) return 6;
  return null;
}

export function matchQuestion(text) {
  if (typeof text !== "string" || text.length > 450) return null;
  const direct = directListTopic(text);
  if (direct !== null) return direct;
  const query = tokens(text);
  if (query.size < 2) return null;
  const length = norm(query);
  const scores = Array(7).fill(0);
  for (const { words, topic, norm: size } of examples) {
    const overlap = [...words].filter(word => query.has(word));
    if (overlap.length < 2) continue;
    const score = overlap.reduce((sum, word) => sum + weight(word), 0) / (length * size);
    scores[topic] = Math.max(scores[topic], score);
  }
  const ranking = scores.map((score, topic) => ({ score, topic })).sort((a,b) => b.score-a.score);
  return ranking[0].score >= 0.73 && ranking[0].score - ranking[1].score >= 0.12 ? ranking[0].topic : null;
}

export function recordAnswer(topic, data, locale) {
  const words = labels[locale.split("-")[0]] || labels.en;
  let rows;
  if (topic <= 1) rows = data.bills.filter(b => b.status === (topic === 0 ? "Unpaid" : "Paid")).map(b => b.name + " " + currency(b.amount));
  if (topic === 2) rows = data.reminders.filter(r => Number.isFinite(r.next)).map(r => r.title + " · " + new Date(r.next).toLocaleString(locale));
  if (topic === 3) rows = data.mandates.filter(m => m.status === "Active").map(m => `${m.name} ${currency(m.amount)} · ${m.cycle}`);
  if (topic === 4) rows = data.documents.map(d => d.name);
  if (topic === 5) rows = data.tickets.filter(t => t.status === "Confirmed").map(t => t.name);
  if (topic === 6) rows = data.contacts.map(contact => contact.name);
  return words[topic] + " · " + (rows.join(", ") || words[7]);
}

export function isGreeting(text) {
  return typeof text === "string" && /^(?:hi|hello|hey|hiya|hi there|hello there|namaste|namaskar)[,!.?\s]*$/iu.test(text.trim());
}
