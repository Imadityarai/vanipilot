export const operations = Object.freeze({
  revoke_mandate: ["PhonePe"],
  pay_bill: ["PhonePe"],
  send_money: ["PhonePe"],
  share_document: ["DigiLocker", "WhatsApp"],
  cancel_ticket: ["IRCTC"],
  add_reminders: ["Reminders"],
});

const kinds = ["answer", "clarify", "action"];
const repeats = ["once", "daily", "monthly"];
const object = (properties) => ({ type: "object", additionalProperties: false, required: Object.keys(properties), properties });
const string = { type: "string" };
const schedule = object({
  title: string,
  repeat: { type: "string", enum: repeats },
  minute: { type: "integer" },
  day: { type: ["integer", "null"] },
});

export const modelSchema = object({
  kind: { type: "string", enum: kinds },
  answer: string,
  operation: { type: "string", enum: ["none", ...Object.keys(operations)] },
  evidence: string,
  target: string,
  schedules: { type: "array", items: schedule },
});
export const actionSchema = object({
  operation: modelSchema.properties.operation,
  schedules: modelSchema.properties.schedules,
});
export const answerSchema = object({ answer: string });
export const answerFormatInstruction = "Return one JSON object with a nonempty string key named answer.";

const keysMatch = (value, keys) =>
  value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === keys.length
  && keys.every((key) => Object.hasOwn(value, key));
const short = (value, maximum) => typeof value === "string" && value.length <= maximum;

function cleanAnswer(value) {
  if (!short(value, 1200) || !value.trim()) return null;
  const words = value.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  if (!words.length) return null;
  const counts = new Map();
  for (const word of words) {
    const count = (counts.get(word) ?? 0) + 1;
    if (count >= 8 && count / words.length >= 0.4) return null;
    counts.set(word, count);
  }
  return { kind: "answer", answer: value.trim() };
}

export function parseModelAnswer(value) {
  return keysMatch(value, answerSchema.required) ? cleanAnswer(value.answer) : null;
}

export function parseModelAction(value, raw) {
  if (!keysMatch(value, actionSchema.required) || !Array.isArray(value.schedules)) return null;
  if (value.operation === "none" && !value.schedules.length) {
    return { kind: "clarify", answer: "Please name the task and the record you want me to use." };
  }
  return parseModelResult({
    kind: "action", answer: "", operation: value.operation, evidence: raw.trim(), target: "", schedules: value.schedules,
  });
}

export function parseModelResult(value) {
  if (!keysMatch(value, modelSchema.required) || !kinds.includes(value.kind) || !short(value.answer, 1200)
    || !short(value.evidence, 450) || !short(value.target, 120) || !Array.isArray(value.schedules)
    || value.schedules.length > 5) return null;
  if (value.kind !== "action") {
    const answer = cleanAnswer(value.answer);
    return answer ? { ...answer, kind: value.kind } : null;
  }
  if (!Object.hasOwn(operations, value.operation) || !value.evidence.trim()) return null;
  if (value.operation !== "add_reminders" && value.schedules.length) return null;
  if (value.operation === "add_reminders" && (!value.schedules.length || value.target)) return null;
  if (value.schedules.some((row) => !keysMatch(row, schedule.required) || !short(row.title, 80) || !row.title.trim()
    || !repeats.includes(row.repeat) || !Number.isInteger(row.minute) || row.minute < 0 || row.minute >= 1440
    || (row.repeat === "monthly" ? !Number.isInteger(row.day) || row.day < 1 || row.day > 31 : row.day !== null))) return null;
  const target = value.target.trim();
  return {
    kind: "action", operation: value.operation, evidence: value.evidence.trim(),
    target: /^(?:none|null|n\/a)$/i.test(target) ? "" : target,
    schedules: value.schedules.map(({ title, repeat, minute, day }) => ({
      title: title.trim(), repeat, minute, ...(repeat === "monthly" ? { day } : {}),
    })),
  };
}

// Full credentials aren't needed for interpreting requests about sample apps.
export function containsCredential(value) {
  return /(?:otp|upi\s*pin|password|passcode|cvv|card number|aadhaar number|ओटीपी|पिन|पासवर्ड)\D{0,24}[\d०-९]{3,19}/iu.test(value)
    || /(?:^|\D)[\d०-९]{12,19}(?:$|\D)/u.test(value);
}
