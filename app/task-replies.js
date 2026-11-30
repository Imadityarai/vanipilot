import { caption } from "../lib/session.mjs";

const regional = {
  "mr-IN": {
    bills: (n, total) => `${n} बिले बाकी आहेत. एकूण रक्कम ${total} आहे.`,
    clear: "तुमचे कोणतेही बिल बाकी नाही.",
    saved: (n) => `या डिव्हाइसवर ${n} आठवणी जतन केल्या.`,
    duplicate: "या आठवणी आधीच जतन केल्या आहेत.",
  },
  "ta-IN": {
    bills: (n, total) => `${n} பில்கள் நிலுவையில் உள்ளன. மொத்தம் ${total}.`,
    clear: "நிலுவையில் பில்கள் எதுவும் இல்லை.",
    saved: (n) => `இந்தச் சாதனத்தில் ${n} நினைவூட்டல்கள் சேமிக்கப்பட்டன.`,
    duplicate: "இந்த நினைவூட்டல்கள் ஏற்கனவே சேமிக்கப்பட்டுள்ளன.",
  },
  "te-IN": {
    bills: (n, total) => `${n} బిల్లులు బకాయి ఉన్నాయి. మొత్తం ${total}.`,
    clear: "బకాయి బిల్లులు ఏవీ లేవు.",
    saved: (n) => `ఈ పరికరంలో ${n} రిమైండర్‌లు సేవ్ అయ్యాయి.`,
    duplicate: "ఈ రిమైండర్‌లు ఇప్పటికే సేవ్ అయ్యాయి.",
  },
  "bn-IN": {
    bills: (n, total) => `${n}টি বিল বকেয়া আছে। মোট ${total}।`,
    clear: "আপনার কোনো বিল বকেয়া নেই।",
    saved: (n) => `এই ডিভাইসে ${n}টি রিমাইন্ডার সেভ হয়েছে।`,
    duplicate: "এই রিমাইন্ডারগুলো আগেই সেভ হয়েছে।",
  },
  "kn-IN": {
    bills: (n, total) => `${n} ಬಿಲ್‌ಗಳು ಬಾಕಿ ಇವೆ. ಒಟ್ಟು ${total}.`,
    clear: "ನಿಮ್ಮ ಯಾವುದೇ ಬಿಲ್ ಬಾಕಿ ಇಲ್ಲ.",
    saved: (n) => `ಈ ಸಾಧನದಲ್ಲಿ ${n} ಜ್ಞಾಪನೆಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ.`,
    duplicate: "ಈ ಜ್ಞಾಪನೆಗಳನ್ನು ಈಗಾಗಲೇ ಉಳಿಸಲಾಗಿದೆ.",
  },
};

function inLanguage(message, language, translated) {
  const text = translated ?? (language === "hi-IN" ? message.hi : message.en);
  return { ...caption(text, text, ""), spoken: text, locale: translated || language === "hi-IN" ? language : "en-IN" };
}

export function pendingBillsReply(count, total, language) {
  const message = count ? caption(
    `${count} pending ${count === 1 ? "bill" : "bills"}. Total due ${total}.`,
    `${count} बिल बाकी हैं। कुल रकम ${total} है।`, "",
  ) : caption("You have no pending bills.", "आपका कोई बिल बाकी नहीं है।", "");
  const words = regional[language];
  return inLanguage(message, language, count ? words?.bills(count, total) : words?.clear);
}

export function savedRemindersReply(message, count, language) {
  const words = regional[language];
  return inLanguage(message, language, count ? words?.saved(count) : words?.duplicate);
}
