export const categories = ["Entertainment", "Productivity", "Utilities", "Health", "Education", "Other"];
export const categoryColors = { Entertainment: "#8661c1", Productivity: "#3976d5", Utilities: "#c3842c", Health: "#2b9175", Education: "#b35d91", Other: "#718096" };
export const services = [
    { name: "Netflix", category: "Entertainment", color: "#e50914", mark: "N" },
    { name: "Spotify", category: "Entertainment", color: "#168c46", mark: "S" },
    { name: "YouTube Premium", category: "Entertainment", color: "#e32727", mark: "▶" },
    { name: "Amazon Prime", category: "Entertainment", color: "#167eac", mark: "a" },
    { name: "Disney+", category: "Entertainment", color: "#304b9a", mark: "D+" },
    { name: "Apple Music", category: "Entertainment", color: "#d23b61", mark: "♫" },
    { name: "Notion", category: "Productivity", color: "#252b33", mark: "N" },
    { name: "ChatGPT", category: "Productivity", color: "#168576", mark: "✳" },
    { name: "Microsoft 365", category: "Productivity", color: "#d66e2d", mark: "M" },
    { name: "Google One", category: "Utilities", color: "#3976d5", mark: "G" },
    { name: "Coursera", category: "Education", color: "#2a60ba", mark: "C" }
];
export const money = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);
export const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const formatDate = (value) => new Date(value + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
export const addDays = (key, days) => { const date = new Date(key + "T12:00:00"); date.setDate(date.getDate() + days); return dateKey(date); };
export const daysUntil = (key, today) => Math.round((Date.parse(key + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
export const monthlyCost = (item) => item.amount / (item.cycle === "yearly" ? 12 : 1);
export const isTrial = (item, today) => item.status === "active" && !!item.trialEndsOn && item.trialEndsOn > today;
export const occurrences = (subscription, start, end) => {
    if (subscription.status !== "active") return [];
    const anchor = new Date(subscription.renewalDate + "T12:00:00");
    const result = [];
    for (let offset = 0; offset <= 2400; offset += subscription.cycle === "yearly" ? 12 : 1) {
        const date = new Date(anchor.getFullYear(), anchor.getMonth() + offset, 1, 12);
        date.setDate(Math.min(anchor.getDate(), new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
        const key = dateKey(date);
        if (key > end) break;
        if (key >= start) result.push({ ...subscription, date: key });
    }
    return result;
};
export const upcomingRenewals = (items, start, end) => items.flatMap((item) => occurrences(item, start, end)).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
export const nextRenewal = (item, today) => occurrences(item, today, addDays(today, 366))[0];
export const dueReminders = (items, today) => upcomingRenewals(items.filter((item) => item.remindersEnabled !== false), today, addDays(today, 30)).filter((item) => daysUntil(item.date, today) <= (item.reminderDays ?? 3));
export const priceChange = (item) => {
    const history = item.priceHistory || [];
    if (history.length < 2) return 0;
    return monthlyCost(history.at(-1)) - monthlyCost(history.at(-2));
};
const csvCell = (value) => {
    let text = String(value ?? "");
    if (/^[\s]*[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
};
export const subscriptionsCSV = (items) => [
    ["Service", "Amount (INR)", "Billing cycle", "Category", "Status", "Billing date", "Trial ends", "Reminder days", "Reminders enabled", "Notes"],
    ...items.map((item) => [item.name, item.amount, item.cycle, item.category, item.status, item.renewalDate, item.trialEndsOn, item.reminderDays ?? 3, item.remindersEnabled !== false, item.notes])
].map((row) => row.map(csvCell).join(",")).join("\r\n");
const icsText = (value) => String(value).replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll(",", "\\,").replaceAll(";", "\\;").replaceAll("\r", "");
export const renewalCalendar = (items, today, stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")) => {
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Subscription Tracker//Renewals//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    for (const item of upcomingRenewals(items, today, addDays(today, 365))) {
        lines.push("BEGIN:VEVENT", `UID:${item._id}-${item.date}@subscription-tracker.local`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${item.date.replaceAll("-", "")}`, `DTEND;VALUE=DATE:${addDays(item.date, 1).replaceAll("-", "")}`, `SUMMARY:${icsText(item.name + (item.trialEndsOn === item.date ? " trial ends" : " renewal"))}`, `DESCRIPTION:${icsText(money(item.amount) + " / " + item.cycle + ". Projected charge; manage billing with your provider.")}`);
        if (item.remindersEnabled !== false) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(item.name + " renewal reminder")}`, `TRIGGER:-P${item.reminderDays ?? 3}D`, "END:VALARM");
        lines.push("END:VEVENT");
    }
    lines.push("END:VCALENDAR");
    // Fold by UTF-8 byte length, including the continuation space (RFC 5545).
    return lines.map((line) => {
        const parts = []; let part = ""; let size = 0;
        for (const char of line) {
            const bytes = new TextEncoder().encode(char).length;
            if (size + bytes > 75) { parts.push(part); part = " "; size = 1; }
            part += char; size += bytes;
        }
        parts.push(part); return parts.join("\r\n");
    }).join("\r\n") + "\r\n";
};
export const downloadFile = (contents, type, filename) => {
    const url = URL.createObjectURL(new Blob([contents], { type }));
    const link = document.createElement("a"); link.href = url; link.download = filename;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
