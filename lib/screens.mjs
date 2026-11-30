import { apps, currency, pendingBillSummary, scheduleLabel } from "./scenario.mjs";

const edge = (id, label, to, detail, icon = "arrow") => ({ id, label, to, detail, icon });
const item = (id, label, detail, status, to) => ({ id, label, detail, status, to });
const screen = (app, title, subtitle, rows, extra = {}) => ({ app, title, subtitle, rows, ...extra });
const home = edge("home", "App launcher", "home");
const back = (label, to) => edge("back", label, to);

export function observe(view, data, intent) {
  const doc = data.documents.find(({ id }) => id === intent?.entities?.documentId);
  const contact = data.contacts.find(({ id }) => id === intent?.entities?.contactId);
  const [kind, target] = view.split(":");
  switch (kind) {
    case "home":
      return screen(null, "Demo phone", "Choose an app to look around.", Object.entries(apps).map(([id, app]) =>
        edge(`open-${id}`, app.name, id, undefined, id)));
    case "phonepe":
      return screen("phonepe", "Home", "Payments and account settings", [
        edge("send-money-entry", "Send money", "transfer-contacts", "Send to a sample contact", "card"),
        edge("profile", "Profile", "profile", "Manage your account", "person"),
        edge("bill-list", "Electricity bills", "bills", "View and pay bills", "bolt"),
      ], { back: home });
    case "profile":
      return screen("phonepe", "Profile", "Payment preferences", [
        edge("autopay", "AutoPay", "mandates", "Manage recurring payments", "card"),
      ], { back: back("PhonePe", "phonepe") });
    case "mandates":
      return screen("phonepe", "AutoPay", "Your recurring payments", data.mandates.map((row) =>
        item(row.id, row.name, `${currency(row.amount)} · ${row.cycle}`, row.status, `mandate:${row.id}`)),
      { back: back("Profile", "profile") });
    case "active-mandates":
      return screen("phonepe", "Active AutoPays", "Recurring payments that are still active", data.mandates
        .filter(({ status }) => status === "Active")
        .map((row) => item(row.id, row.name, `${currency(row.amount)} · ${row.cycle}`, row.status, `mandate:${row.id}`)),
      { back: back("PhonePe", "phonepe"), emptyMessage: "No active AutoPays." });
    case "mandate": {
      const row = data.mandates.find(({ id }) => id === target);
      if (!row) return null;
      return screen("phonepe", row.name, "AutoPay details", [
        item("amount", currency(row.amount), `${row.cycle} charge`, row.status),
        ...(row.status === "Active" ? [item("revoke", "Revoke AutoPay", "Requires approval and demo keypad")] : []),
      ], { back: back("AutoPay", "mandates") });
    }
    case "bills":
      return screen("phonepe", "Electricity bills", "Linked providers", data.bills.map((row) =>
        item(row.id, row.name, currency(row.amount), row.status, `bill:${row.id}`)), { back: back("PhonePe", "phonepe") });
    case "paid-bills":
      return screen("phonepe", "Paid bills", "Bills already paid", data.bills.filter(({ status }) => status === "Paid").map((row) =>
        item(row.id, row.name, currency(row.amount), row.status)), { back: back("PhonePe", "phonepe"), emptyMessage: "No paid bills yet." });
    case "pending-bills": {
      const { bills, total } = pendingBillSummary(data);
      return screen("phonepe", "Pending bills", `${total} total due`, bills.map((row) =>
        item(row.id, row.name, currency(row.amount), row.status)), {
        back: back("All bills", "bills"), emptyMessage: "No pending bills.",
      });
    }
    case "bill": {
      const row = data.bills.find(({ id }) => id === target);
      if (!row) return null;
      return screen("phonepe", row.name, "Electricity bill", [
        item("amount", currency(row.amount), "Total due", row.status),
        ...(row.status === "Unpaid" ? [item("pay", "Pay bill", "Requires approval and demo keypad")] : []),
      ], { back: back("Electricity bills", "bills") });
    }
    case "transfer-contacts":
      return screen("phonepe", "Send money", "Choose a sample contact. No real money is sent.", data.contacts.map((row) =>
        item(row.id, row.name, "Sample PhonePe contact", null, `transfer-recipient:${row.id}`)),
      { back: back("PhonePe", "phonepe") });
    case "transfer-recipient":
      if (!contact) return null;
      return screen("phonepe", "Choose recipient", "Demo contact selected", [
        item(contact.id, contact.name, "Sample PhonePe contact"),
        edge("continue-transfer", "Review transfer", `transfer:${contact.id}`, "Check recipient and amount", "arrow"),
      ], { back: back("Contacts", "transfer-contacts") });
    case "transfer":
      if (!contact || !intent?.entities?.amount) return null;
      return screen("phonepe", "Review transfer", "Demo only · no real money will be sent", [
        item("recipient", contact.name, "To sample contact"),
        item("amount", currency(intent.entities.amount), "Amount"),
        item("send-money", "Send demo money", "Requires approval and demo keypad"),
      ], { back: back("Recipient", `transfer-recipient:${contact.id}`) });
    case "transfers":
      return screen("phonepe", "Demo transfers", "Simulated only · no real money was sent", data.transfers.map((row) =>
        item(row.id, row.recipient, currency(row.amount), "Demo sent")),
      { back: back("PhonePe", "phonepe"), emptyMessage: "No demo transfers yet." });
    case "locker":
      return screen("locker", "Home", "Sample digital documents", [
        edge("issued", "Issued documents", "issued", "Browse sample records", "file"),
      ], { back: home });
    case "issued":
      return screen("locker", "Issued documents", "Sample records", data.documents.map((row) =>
        item(row.id, row.name, row.issuer, "PDF", `document:${row.id}`)), { back: back("DigiLocker", "locker") });
    case "document": {
      const row = data.documents.find(({ id }) => id === target);
      if (!row) return null;
      return screen("locker", row.name, "Fictitious document", [
        { ...item("file", row.file, "Open sample PDF", "PDF"), href: `/samples/${row.file}` },
        ...(doc?.id === row.id ? [edge("export", "Export sample PDF", `export:${row.id}`, "Prepare attachment preview", "file")] : []),
      ], { back: back("Issued documents", "issued") });
    }
    case "export":
      return doc?.id === target ? screen("locker", "Share sheet", doc.file, [
        edge("share-whatsapp", "WhatsApp", "whatsapp", "Choose a sample chat", "whatsapp"),
      ], { back: back(doc.name, `document:${doc.id}`) }) : null;
    case "whatsapp":
      return screen("whatsapp", "Chats", "Sample contacts", data.contacts.map((row) =>
        item(row.id, row.name, "Sample contact", null, `chat:${row.id}`)), { back: home });
    case "chat": {
      const row = data.contacts.find(({ id }) => id === target);
      if (!row) return null;
      const messages = data.messages.filter(({ contactId }) => contactId === row.id);
      return screen("whatsapp", row.name, "Sample chat", [
        ...messages.map((message) => ({ ...item(message.id, message.file, "Demo attachment sent", "Sent"), href: `/samples/${message.file}` })),
        ...(doc && contact?.id === row.id ? [edge("preview", "Review attachment", `preview:${row.id}`, doc.file, "file")] : []),
      ], { back: back("Chats", "whatsapp") });
    }
    case "preview":
      return doc && contact?.id === target ? screen("whatsapp", "Attachment preview", `To ${contact.name}`, [
        { ...item("file", doc.file, "Open sample PDF", "PDF"), href: `/samples/${doc.file}` },
        item("send", "Send attachment", "Requires approval and a manual tap"),
      ], { back: back(contact.name, `chat:${contact.id}`) }) : null;
    case "rail":
      return screen("rail", "Home", "Train bookings", [edge("bookings", "My bookings", "bookings", "Find your reservation", "train")], { back: home });
    case "bookings":
      return screen("rail", "My bookings", "Sample reservations", data.tickets.map((row) =>
        item(row.id, row.name, `PNR ${row.pnr}`, row.status, `ticket:${row.id}`)), { back: back("IRCTC", "rail") });
    case "confirmed-tickets":
      return screen("rail", "Booked tickets", "Confirmed sample reservations", data.tickets.filter(({ status }) => status === "Confirmed").map((row) =>
        item(row.id, row.name, `PNR ${row.pnr}`, row.status, `ticket:${row.id}`)), { back: back("IRCTC", "rail"), emptyMessage: "No confirmed tickets." });
    case "ticket": {
      const row = data.tickets.find(({ id }) => id === target);
      if (!row) return null;
      return screen("rail", row.name, row.route, [
        item("pnr", `PNR ${row.pnr}`, `Sample refund ${currency(row.refund)}`, row.status),
        ...(row.status === "Confirmed" ? [item("cancel-ticket", "Cancel ticket", "Requires approval and a manual tap")] : []),
      ], { back: back("My bookings", "bookings") });
    }
    case "reminders":
      return screen("reminders", "Voice reminders", "Saved on this device", data.reminders.map((row) =>
        item(row.id, row.title, scheduleLabel(row), row.next === null ? "Done" : "On")), { back: home });
    default:
      return null;
  }
}

export function goalView({ goal, entities }) {
  return {
    revoke_mandate: `mandate:${entities.mandateId}`,
    pay_bill: `bill:${entities.billId}`,
    send_money: `transfer:${entities.contactId}`,
    share_document: `preview:${entities.contactId}`,
    cancel_ticket: `ticket:${entities.ticketId}`,
    add_reminders: "reminders",
  }[goal];
}

export const actionControl = {
  revoke_mandate: "revoke",
  pay_bill: "pay",
  send_money: "send-money",
  share_document: "send",
  cancel_ticket: "cancel-ticket",
};

export function planRoute(start, intent, data) {
  const finish = goalView(intent);
  const queue = [{ view: start, steps: [], exported: false }];
  const visited = new Set();
  for (const { view, steps, exported } of queue) {
    const key = `${view}/${exported}`;
    if (visited.has(key)) continue;
    visited.add(key);
    const observed = observe(view, data, intent);
    if (!observed) continue;
    const requiredControl = actionControl[intent.goal];
    const allowed = intent.goal !== "share_document" || exported;
    if (view === finish && allowed && (!requiredControl || observed.rows.some(({ id }) => id === requiredControl))) return steps;
    const controls = [...observed.rows, observed.back, view === "home" ? null : home];
    for (const control of controls) {
      if (!control?.to || (control.id === "preview" && !exported)) continue;
      queue.push({
        view: control.to,
        steps: [...steps, { view, control: control.id, label: control.label, next: control.to }],
        exported: exported || control.id === "export",
      });
    }
  }
  return null;
}
