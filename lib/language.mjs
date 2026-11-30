export const languages = Object.freeze({
  "en-IN": "English",
  "hi-IN": "हिन्दी / Hinglish",
  "mr-IN": "मराठी",
  "ta-IN": "தமிழ்",
  "te-IN": "తెలుగు",
  "bn-IN": "বাংলা",
  "kn-IN": "ಕನ್ನಡ",
});

export const languageNames = Object.freeze({
  "en-IN": "English",
  "hi-IN": "Hindi (or Hinglish if the user is code-mixing)",
  "mr-IN": "Marathi (मराठी)",
  "ta-IN": "Tamil (தமிழ்)",
  "te-IN": "Telugu (తెలుగు)",
  "bn-IN": "Bengali (বাংলা)",
  "kn-IN": "Kannada (ಕನ್ನಡ)",
});

const scriptLocales = [
  [/\p{Script=Bengali}/gu, "bn-IN"],
  [/\p{Script=Tamil}/gu, "ta-IN"],
  [/\p{Script=Telugu}/gu, "te-IN"],
  [/\p{Script=Kannada}/gu, "kn-IN"],
  [/\p{Script=Devanagari}/gu, "hi-IN"],
];
const marathi = /(?<![\p{L}\p{M}])(?:आहे|आहात|आहेत|नाही|माझा|माझी|माझे|माझ्या|तुम्ही|तुमचे|तुमच्या|तुम्हाला|मला|आम्हाला|आपल्या|आपल्याला|आपल्याकडे|म्हणजे|काय|कसे|कशी|कसा|कोणते|कोणत्या|कोणता|दाखवा|सांगा|आणि|करणे|करा|करतो|असल्यास|वापरून|वापरते|होणारे|उद्या|सकाळी|वाजता|बिले|पैसे|रक्कम|भरायची|काढा)(?![\p{L}\p{M}])/gu;
const hindi = /(?<![\p{L}\p{M}])(?:है|हैं|था|मुझे|आपका|आपकी|क्या|कैसे|बताइए|बताओ|दिखाओ|नहीं|चाहिए|करो|करना|कल|रुपये|लेना)(?![\p{L}\p{M}])/gu;
const hinglish = /\b(?:kya|kaise|kripya|mujhe|mere|mera|meri|kitne|kitna|batao|bataiye|dikhao|karna|karo|kar do|band karo|bhar do|hain|haan|nahi|rupaye|kaun|baaki|dawai|subah|shaam|tareekh)\b/giu;
const romanMarathi = /\b(?:majha|majhe|majhi|mazha|maze|mazhi|tumhi|tumhala|aahes|aahat|ahet|sanga|dakhva|udya|sakaali|vazta|karaycha|karayche)\b/giu;

export function supportedLocale(value) {
  const prefix = typeof value === "string" ? value.toLowerCase().split("-")[0] : "";
  return Object.keys(languages).find((locale) => locale.toLowerCase().startsWith(`${prefix}-`));
}

export function replyLocale(text, hint) {
  const source = String(text).normalize("NFKC");
  const fallback = supportedLocale(hint);
  const latin = source.match(/\p{Script=Latin}/gu)?.length ?? 0;
  const script = scriptLocales.map(([pattern, locale]) => ({ locale, count: source.match(pattern)?.length ?? 0 }))
    .sort((first, second) => second.count - first.count)[0];

  if (script.count && script.count * 2 >= latin) {
    if (script.locale !== "hi-IN") return script.locale;
    const mr = source.match(marathi)?.length ?? 0;
    const hi = source.match(hindi)?.length ?? 0;
    if (mr > hi) return "mr-IN";
    if (hi > mr) return "hi-IN";
    return fallback === "mr-IN" ? fallback : "hi-IN";
  }

  const romanMr = source.match(romanMarathi)?.length ?? 0;
  const romanHi = source.match(hinglish)?.length ?? 0;
  if (romanMr > romanHi) return "mr-IN";
  if (romanHi > romanMr) return "hi-IN";
  if (latin >= 3) return "en-IN";
  return fallback ?? "en-IN";
}
