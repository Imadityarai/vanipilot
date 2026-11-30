import assert from "node:assert/strict";
import test from "node:test";
import { replyLocale } from "../lib/language.mjs";
import { interpret } from "../lib/intent.mjs";
import { sampleState } from "../lib/scenario.mjs";

test("each turn can switch languages independently of the last or selected locale", () => {
  const turns = [
    ["What is AutoPay?", "en-IN"],
    ["ऑटोपे म्हणजे काय?", "mr-IN"],
    ["अटो पे मन्जे आपल्या खात्यातून नियमित पेमेंट करण्यासाठी वापरते", "mr-IN"],
    ["ऑटोपे कैसे काम करता है?", "hi-IN"],
    ["தானியங்கி கட்டணம் என்றால் என்ன?", "ta-IN"],
    ["ఆటోపే ఎలా పనిచేస్తుంది?", "te-IN"],
    ["স্বয়ংক্রিয় পেমেন্ট কী?", "bn-IN"],
    ["ಸ್ವಯಂಚಾಲಿತ ಪಾವತಿ ಎಂದರೇನು?", "kn-IN"],
    ["How do monthly payments work?", "en-IN"],
    ["Mere pending bill batao", "hi-IN"],
  ];
  let previousLocale;
  for (const [turn, expected] of turns) {
    const actual = replyLocale(turn, previousLocale);
    assert.equal(actual, expected, turn);
    previousLocale = actual;
  }
});

test("regional pending bill requests use the same read-only lookup", () => {
  const data = sampleState();
  for (const turn of ["माझी थकीत बिले कोणती आहेत?", "நிலுவையில் உள்ள பில்களை காட்டு", "నా బకాయి బిల్లులు చూపించు",
    "আমার বকেয়া বিলগুলো দেখাও", "ನನ್ನ ಬಾಕಿ ಬಿಲ್‌ಗಳನ್ನು ತೋರಿಸು"]) {
    assert.equal(interpret(turn, data).kind, "lookup", turn);
  }
});

test("a Marathi reminder uses the requested time and preserves the title", () => {
  const now = new Date(2026, 10, 30, 12).getTime();
  const result = interpret("उद्या सकाळी सहा वाजता औषध घेण्याची आठवण करून द्या", sampleState(), { now });
  assert.equal(result.kind, "ready");
  assert.deepEqual(result.intent.schedule, [{ date: "2026-12-01", title: "औषध घेण्याची", minute: 360, repeat: "once" }]);
});
