export const currency = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(amount);

export function pendingBillSummary({ bills }) {
  const unpaid = bills.filter(({ status }) => status === "Unpaid");
  return { bills: unpaid, total: currency(unpaid.reduce((sum, bill) => sum + bill.amount, 0)) };
}

export const sampleState = () => ({
  mandates: [
    { id: "jio", name: "JioCinema", aliases: ["jio cinema", "jio", "जियो सिनेमा"], amount: 199, cycle: "Monthly", status: "Active" },
    { id: "hotstar", name: "Disney+ Hotstar", aliases: ["hotstar", "हॉटस्टार"], amount: 299, cycle: "Monthly", status: "Active" },
    { id: "zomato", name: "Zomato Gold", aliases: ["zomato", "ज़ोमैटो", "जोमैटो"], amount: 299, cycle: "Quarterly", status: "Active" },
  ],
  bills: [
    { id: "bses", name: "BSES Rajdhani Power", aliases: ["bses", "electricity", "power bill", "power dues", "bijli", "बिजली"], amount: 1420, status: "Unpaid" },
  ],
  documents: [
    { id: "aadhaar", name: "Aadhaar Card", aliases: ["aadhaar", "aadhar", "adhaar", "आधार"], file: "aadhaar-sample.pdf", issuer: "UIDAI sample" },
    { id: "pan", name: "PAN Card", aliases: ["pan", "पैन"], file: "pan-sample.pdf", issuer: "Income Tax sample" },
  ],
  contacts: [
    { id: "rahul", name: "Rahul", aliases: ["beta", "bete", "son", "राहुल", "बेटा", "बेटे"] },
    { id: "priya", name: "Priya", aliases: ["beti", "daughter", "प्रिया", "बेटी"] },
  ],
  tickets: [
    { id: "rajdhani", name: "Rajdhani Express", aliases: ["rajdhani", "राजधानी", "patna", "पटना"], pnr: "4829103456", route: "Patna Jn to New Delhi", refund: 1840, status: "Confirmed" },
    { id: "shatabdi", name: "Shatabdi Express", aliases: ["shatabdi", "शताब्दी", "chandigarh"], pnr: "5372196408", route: "New Delhi to Chandigarh", refund: 650, status: "Confirmed" },
  ],
  messages: [],
  transfers: [],
  reminders: [],
  history: [],
});

export const apps = {
  phonepe: { name: "PhonePe", short: "Pe", color: "purple" },
  locker: { name: "DigiLocker", short: "D", color: "indigo" },
  whatsapp: { name: "WhatsApp", short: "W", color: "green" },
  rail: { name: "IRCTC", short: "IR", color: "orange" },
  reminders: { name: "Reminders", short: "R", color: "blue" },
};

export const presets = [
  { id: "autopay", icon: "card", title: "Stop an AutoPay", label: "PhonePe", text: "PhonePe mein 199 rupaye ka auto-pay band kar do." },
  { id: "document", icon: "file", title: "Send a document", label: "DigiLocker + WhatsApp", text: "DigiLocker se Aadhaar PDF nikaal ke bete ko WhatsApp bhej do." },
  { id: "reminder", icon: "bell", title: "Set reminders", label: "On this device", text: "Roz subah saade aath baje BP ki dawai aur har 5 tareekh ko bijli bill yaad dilana." },
  { id: "pending-bills", icon: "bolt", title: "List pending bills", label: "PhonePe", text: "Show me my pending bills." },
  { id: "bill", icon: "bolt", title: "Pay a bill", label: "PhonePe", text: "PhonePe mein bijli ka bill bhar do." },
  { id: "travel", icon: "train", title: "Cancel a ticket", label: "IRCTC", text: "IRCTC par Rajdhani Express ka ticket cancel karo." },
];

export const scenarios = [
  { title: "Ambiguous amount", text: "PhonePe par 299 ka autopay band karo." },
  { title: "Mid-sentence correction", text: "PhonePe par 199, nahi nahi, 299 wala autopay band karo." },
  { title: "Low confidence", text: "PhonePe par 199 ka autopay band karo.", confidence: 0.43 },
  { title: "Noisy audio", text: "[noise]", confidence: 0.18 },
];

export { languages } from "./language.mjs";

export function localDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function scheduleLabel(schedule, now = new Date()) {
  const hours = Math.floor(schedule.minute / 60);
  const time = `${hours % 12 || 12}:${String(schedule.minute % 60).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
  if (schedule.repeat === "daily") return `Daily at ${time}`;
  if (schedule.repeat === "monthly") return `Day ${schedule.day} of each month at ${time}`;
  const savedTime = schedule.next ?? schedule.last;
  const date = schedule.date ?? localDateKey(Number.isFinite(savedTime) ? new Date(savedTime) : now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (date === localDateKey(now)) return `Today at ${time}`;
  if (date === localDateKey(tomorrow)) return `Tomorrow at ${time}`;
  const day = new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return `${day} at ${time}`;
}
