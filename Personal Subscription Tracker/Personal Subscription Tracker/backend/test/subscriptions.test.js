import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Subscription from "../src/models/Subscription.js";
import Preferences from "../src/models/Preferences.js";

test("subscription CRUD validates input and isolates accounts", async () => {
    process.env.JWT_SECRET = randomBytes(48).toString("hex");
    await mongoose.connect(process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/SmartSubscriptionTracker");
    const users = [];
    let server;
    try {
        for (let i = 0; i < 2; i++) users.push(await User.create({ name: "Subscription Tester", email: `subscription-test-${randomBytes(12).toString("hex")}@example.com`, passwordHash: "test-only-hash" }));
        server = app.listen(0, "127.0.0.1");
        await new Promise((resolve) => server.once("listening", resolve));
        const base = `http://127.0.0.1:${server.address().port}/api/subscriptions`;
        const call = (method, path = "", body, user = 0) => fetch(base + path, { method, headers: { "Content-Type": "application/json", ...(user === null ? {} : { Authorization: "Bearer " + jwt.sign({ userId: String(users[user]._id) }, process.env.JWT_SECRET) }) }, body: body === undefined ? undefined : JSON.stringify(body) });
        const values = { name: "Music", amount: 199.99, cycle: "monthly", category: "Entertainment", renewalDate: "2026-01-31", status: "active", notes: "Family plan" };
        assert.equal((await call("GET", "", undefined, null)).status, 401);
        for (const invalid of [{ amount: -1 }, { amount: 1.001 }, { renewalDate: "2026-02-30" }, { name: " " }, { status: "unknown" }, { category: "unknown" }, { reminderDays: -1 }, { reminderDays: 31 }, { reminderDays: 1.5 }, { remindersEnabled: "yes" }, { trialEndsOn: "2026-02-30" }, { trialEndsOn: "2026-02-01" }]) assert.equal((await call("POST", "", { ...values, ...invalid })).status, 400);
        const created = await call("POST", "", { ...values, user: users[1]._id });
        assert.equal(created.status, 201);
        const { subscription } = await created.json();
        assert.equal(subscription.user, String(users[0]._id));
        assert.equal(subscription.priceHistory.length, 1);
        assert.equal(subscription.reminderDays, 3);
        const path = "/" + subscription._id;
        const logoHeaders = { Authorization: "Bearer " + jwt.sign({ userId: String(users[0]._id) }, process.env.JWT_SECRET) };
        assert.equal((await fetch(base + path + "/logo", { method: "POST", headers: logoHeaders })).status, 400);
        const logoForm = new FormData();
        logoForm.append("logo", new Blob(["image"], { type: "image/png" }), "logo.png");
        const cloudinaryEnv = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"].map((key) => [key, process.env[key]]);
        try {
            for (const [key] of cloudinaryEnv) process.env[key] = "";
            assert.equal((await fetch(base + path + "/logo", { method: "POST", headers: logoHeaders, body: logoForm })).status, 503);
        } finally {
            for (const [key, value] of cloudinaryEnv) {
                if (value === undefined) delete process.env[key];
                else process.env[key] = value;
            }
        }
        const trialValues = { ...values, trialEndsOn: values.renewalDate, reminderDays: 7, remindersEnabled: false };
        const trialResponse = await call("PUT", path, trialValues);
        assert.equal(trialResponse.status, 200);
        const trial = (await trialResponse.json()).subscription;
        assert.equal(trial.trialEndsOn, values.renewalDate);
        assert.equal(trial.reminderDays, 7);
        assert.equal(trial.remindersEnabled, false);
        assert.equal(trial.priceHistory.length, 1);
        assert.equal((await (await call("GET")).json()).subscriptions.length, 1);
        assert.equal((await (await call("GET", "", undefined, 1)).json()).subscriptions.length, 0);
        assert.equal((await call("PUT", path, values, 1)).status, 404);
        assert.equal((await call("DELETE", path, undefined, 1)).status, 404);
        const updated = await call("PUT", path, { ...values, amount: 250, status: "paused" });
        assert.equal(updated.status, 200);
        const updatedItem = (await updated.json()).subscription;
        assert.equal(updatedItem.status, "paused");
        assert.equal(updatedItem.priceHistory.length, 2);
        assert.equal(updatedItem.priceHistory[0].amount, 199.99);
        assert.equal(updatedItem.priceHistory[1].amount, 250);
        const samePrice = await call("PUT", path, { ...values, amount: 250 });
        assert.equal((await samePrice.json()).subscription.priceHistory.length, 2);
        const changedCycle = await call("PUT", path, { ...values, amount: 250, cycle: "yearly", priceHistory: [] });
        assert.equal((await changedCycle.json()).subscription.priceHistory.length, 3);
        const preferences = (method, budget, user = 0) => fetch(base.replace("/subscriptions", "/preferences"), { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + jwt.sign({ userId: String(users[user]._id) }, process.env.JWT_SECRET) }, body: budget === undefined ? undefined : JSON.stringify({ monthlyBudget: budget, user: users[1]._id }) });
        assert.equal((await (await preferences("GET")).json()).monthlyBudget, 0);
        for (const budget of [-1, "200", 0.001, 10000001]) assert.equal((await preferences("PUT", budget)).status, 400);
        assert.equal((await preferences("PUT", 2500.50)).status, 200);
        assert.equal((await (await preferences("GET")).json()).monthlyBudget, 2500.50);
        assert.equal((await (await preferences("GET", undefined, 1)).json()).monthlyBudget, 0);
        assert.equal((await preferences("PUT", 0)).status, 200);
        assert.equal((await (await preferences("GET")).json()).monthlyBudget, 0);
        assert.equal((await call("DELETE", path)).status, 204);
        assert.equal((await call("DELETE", path)).status, 404);
        assert.equal((await call("PUT", "/invalid", values)).status, 404);
    } finally {
        const ids = users.map((user) => user._id);
        await Subscription.deleteMany({ user: { $in: ids } });
        await Preferences.deleteMany({ user: { $in: ids } });
        await User.deleteMany({ _id: { $in: ids } });
        if (server) await new Promise((resolve) => server.close(resolve));
        await mongoose.disconnect();
    }
});

