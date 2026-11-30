import test from "node:test";
import assert from "node:assert/strict";
import { isGreeting, matchQuestion, recordAnswer } from "../lib/similarity.mjs";
import { sampleState } from "../lib/scenario.mjs";
import { observe } from "../lib/screens.mjs";

test("similarity resolves record questions across supported languages", () => {
  for (const text of ["please show paid bills", "भरे हुए बिल दिखाओ", "भरलेली बिले दाखवा", "செலுத்திய பில்களைக் காட்டு", "చెల్లించిన బిల్లులు చూపించు", "পরিশোধ করা বিল দেখাও", "ಪಾವತಿಸಿದ ಬಿಲ್‌ಗಳನ್ನು ತೋರಿಸಿ"]) {
    assert.equal(matchQuestion(text), 1, text);
  }
  assert.equal(matchQuestion("please list my reminders"), 2);
  assert.equal(matchQuestion("what is the weather tomorrow"), null);
  assert.equal(matchQuestion("bills"), null);
});

test("offline lookup lists every active AutoPay, DigiLocker document, and WhatsApp contact", () => {
  const data = sampleState();
  data.mandates.push({ id: "inactive", name: "Old plan", amount: 99, cycle: "Monthly", status: "Revoked" });
  const cases = [
    ["List all pending AutoPays", 3, /JioCinema.*Hotstar.*Zomato Gold/, /Old plan/],
    ["Show every document present in DigiLocker", 4, /Aadhaar Card.*PAN Card/],
    ["List all contacts on WhatsApp", 6, /Rahul.*Priya/],
  ];
  for (const [text, topic, includes, excludes] of cases) {
    assert.equal(matchQuestion(text), topic, text);
    const answer = recordAnswer(topic, data, "en-IN");
    assert.match(answer, includes, text);
    if (excludes) assert.doesNotMatch(answer, excludes, text);
  }
  assert.deepEqual(observe("active-mandates", data).rows.map(({ id }) => id), ["jio", "hotstar", "zomato"]);
  assert.deepEqual(observe("issued", data).rows.map(({ id }) => id), ["aadhaar", "pan"]);
  assert.deepEqual(observe("whatsapp", data).rows.map(({ id }) => id), ["rahul", "priya"]);
});

test("English list requests cover common wording without hijacking definition questions", () => {
  const cases = [
    ["show me all autopays", 3],
    ["list all active autopays", 3],
    ["show pending bills", 0],
    ["what documents do I have in DigiLocker", 4],
    ["show everything in DigiLocker", 4],
  ];
  for (const [text, topic] of cases) assert.equal(matchQuestion(text), topic, text);
  assert.equal(matchQuestion("What is AutoPay?"), null);
});

test("greetings are recognized without mistaking longer requests for greetings", () => {
  assert.equal(isGreeting("Hi!"), true);
  assert.equal(isGreeting("hello there"), true);
  assert.equal(isGreeting("Hi, list all pending bills"), false);
  assert.equal(isGreeting(""), false);
});

test("paid records track the current saved state", () => {
  const data = sampleState();
  assert.match(recordAnswer(1, data, "en-IN"), /None/);
  data.bills[0].status = "Paid";
  assert.match(recordAnswer(1, data, "en-IN"), /1,420/);
  assert.match(recordAnswer(0, data, "en-IN"), /None/);
});
