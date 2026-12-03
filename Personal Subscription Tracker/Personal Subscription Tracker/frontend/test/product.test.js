import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, daysUntil, dueReminders, isTrial, monthlyCost, occurrences, priceChange, renewalCalendar, subscriptionsCSV } from "../src/services/subscriptionUtils.js";
const service = { _id: "test-record", name: "Music", category: "Entertainment", amount: 1200, cycle: "yearly", renewalDate: "2026-12-05", status: "active", reminderDays: 3, remindersEnabled: true };
test("reminder windows include today and respect disabled and inactive services", () => {
    assert.equal(dueReminders([service], "2026-12-02").length, 1);
    assert.equal(dueReminders([service], "2026-12-01").length, 0);
    assert.equal(dueReminders([{ ...service, reminderDays: 0 }], "2026-12-05").length, 1);
    assert.equal(dueReminders([{ ...service, remindersEnabled: false }, { ...service, status: "paused" }], "2026-12-05").length, 0);
    assert.equal(daysUntil("2027-01-01", "2026-12-31"), 1);
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
test("trial charges start on trial end and history compares monthly equivalent prices", () => {
    const trial = { ...service, cycle: "monthly", trialEndsOn: "2026-12-05" };
    assert.ok(isTrial(trial, "2026-12-02"));
    assert.equal(isTrial(trial, "2026-12-05"), false);
    assert.deepEqual(occurrences(trial, "2026-12-01", "2026-12-31").map((item) => item.date), ["2026-12-05"]);
    assert.equal(monthlyCost(service), 100);
    assert.equal(priceChange({ priceHistory: [{ amount: 100, cycle: "monthly" }, { amount: 1800, cycle: "yearly" }] }), 50);
});
test("CSV quotes multiline data and neutralizes spreadsheet formulas", () => {
    const csv = subscriptionsCSV([{ ...service, name: '=HYPERLINK("bad")', notes: 'Hello, "world"\nsecond line' }]);
    assert.ok(csv.includes('"\'=HYPERLINK(""bad"")"'));
    assert.ok(csv.includes('"Hello, ""world""\nsecond line"'));
    assert.ok(csv.startsWith('"Service","Amount (INR)"'));
});
test("calendar exports stable event IDs, escaped text and configured alarms", () => {
    const calendar = renewalCalendar([{ ...service, name: "Music, family; plan\nrenewal", trialEndsOn: service.renewalDate }], "2026-12-02", "20261202T000000Z");
    assert.ok(calendar.includes("UID:test-record-2026-12-05@subscription-tracker.local"));
    assert.ok(calendar.includes("DTSTART;VALUE=DATE:20261205\r\nDTEND;VALUE=DATE:20261206"));
    assert.ok(calendar.includes("TRIGGER:-P3D"));
    assert.ok(calendar.includes("Music\\, family\\; plan\\nrenewal trial ends"));
    assert.equal(renewalCalendar([{ ...service, remindersEnabled: false }], "2026-12-02").includes("VALARM"), false);
    assert.equal(renewalCalendar([{ ...service, status: "cancelled" }], "2026-12-02").includes("VEVENT"), false);
    const unicode = renewalCalendar([{ ...service, name: "音楽".repeat(60) }], "2026-12-02");
    assert.ok(unicode.split("\r\n").every((line) => Buffer.byteLength(line, "utf8") <= 75));
});
