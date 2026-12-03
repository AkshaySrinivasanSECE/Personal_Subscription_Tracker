import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/User.js";

test("authentication against real MongoDB", async (t) => {
    process.env.JWT_SECRET = randomBytes(48).toString("hex");

    await mongoose.connect(
        process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017",
        {
            dbName: "SmartSubscriptionTracker",
            serverSelectionTimeoutMS: 5000
        }
    );

    await User.init();

    const server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));

    const base = "http://127.0.0.1:" + server.address().port;
    const email = "tracker-test-" + Date.now() + "@example.com";
    const password = randomBytes(16).toString("hex");
    let cookie;

    const request = async (path, body, headers = {}) => {
        const response = await fetch(base + path, {
            method: body === undefined ? "GET" : "POST",
            headers: {
                ...(body === undefined ? {} : { "Content-Type": "application/json" }),
                ...headers
            },
            body: body === undefined ? undefined : JSON.stringify(body)
        });

        const data = await response.json();

        assert.equal(JSON.stringify(data).includes("passwordHash"), false);

        return { response, data };
    };

    try {
        await t.test("health identifies application", async () => {
            const { response, data } = await request("/api/health");

            assert.equal(response.status, 200);
            assert.equal(data.application, "Smart Subscription Tracker");
        });

        await t.test("rejects missing JWT", async () => {
            const { response } = await request("/api/auth/me");
            assert.equal(response.status, 401);
        });

        await t.test("validates registration inputs", async () => {
            const { response } = await request("/api/auth/register", {
                name: "A",
                email,
                password: "short"
            });

            assert.equal(response.status, 400);
        });

        await t.test("registers user and normalizes email", async () => {
            const { response, data } = await request("/api/auth/register", {
                name: "  Tracker Tester  ",
                email: "  " + email.toUpperCase() + "  ",
                password
            });

            assert.equal(response.status, 201);
            assert.equal(data.user.email, email);
            assert.equal(data.user.name, "Tracker Tester");

            const user = await User.findOne({ email }).select("+passwordHash");

            assert.ok(user.createdAt);
            assert.ok(user.updatedAt);
            assert.notEqual(user.passwordHash, password);
            assert.ok(await bcrypt.compare(password, user.passwordHash));
            assert.equal(user.toJSON().passwordHash, undefined);
        });

        await t.test("rejects duplicate email", async () => {
            const { response } = await request("/api/auth/register", {
                name: "Tracker Tester",
                email,
                password
            });

            assert.equal(response.status, 409);
        });

        await t.test("rejects incorrect password", async () => {
            const { response } = await request("/api/auth/login", {
                email,
                password: "incorrect-password"
            });

            assert.equal(response.status, 401);
        });

        await t.test("rejects non-string credentials without crashing", async () => {
            const { response } = await request("/api/auth/login", {
                email: { $ne: null },
                password
            });

            assert.equal(response.status, 400);
        });

        await t.test("login sets HttpOnly strict cookie", async () => {
            const { response, data } = await request("/api/auth/login", {
                email: email.toUpperCase(),
                password
            });

            assert.equal(response.status, 200);
            assert.equal(data.user.email, email);
            assert.equal(data.token, undefined);

            const header = response.headers.get("set-cookie");

            assert.match(header, /HttpOnly/);
            assert.match(header, /SameSite=Strict/);

            cookie = header.split(";")[0];
        });

        await t.test("cookie restores current user repeatedly", async () => {
            for (let index = 0; index < 2; index++) {
                const { response, data } = await request(
                    "/api/auth/me",
                    undefined,
                    { Cookie: cookie }
                );

                assert.equal(response.status, 200);
                assert.equal(data.user.email, email);
            }
        });

        await t.test("Bearer authentication is supported", async () => {
            const { response } = await request("/api/auth/me", undefined, {
                Authorization: "Bearer " + cookie.slice(12)
            });

            assert.equal(response.status, 200);
        });

        await t.test("rejects invalid and expired JWT", async () => {
            const invalid = await request("/api/auth/me", undefined, {
                Authorization: "Bearer invalid"
            });

            assert.equal(invalid.response.status, 401);

            const token = jwt.sign(
                { userId: new mongoose.Types.ObjectId().toString() },
                process.env.JWT_SECRET,
                { expiresIn: -1 }
            );

            const expired = await request("/api/auth/me", undefined, {
                Authorization: "Bearer " + token
            });

            assert.equal(expired.response.status, 401);
        });

        await t.test("rejects foreign origins", async () => {
            const { response } = await request(
                "/api/auth/login",
                { email, password },
                { Origin: "https://untrusted.example" }
            );

            assert.equal(response.status, 403);
        });

        await t.test("allows configured CORS origin", async () => {
            const { response } = await request("/api/auth/me", undefined, {
                Origin: "http://localhost:5173",
                Cookie: cookie
            });

            assert.equal(
                response.headers.get("access-control-allow-origin"),
                "http://localhost:5173"
            );

            assert.equal(
                response.headers.get("access-control-allow-credentials"),
                "true"
            );
        });

        await t.test("logout clears cookie and unauthenticated request fails", async () => {
            const { response } = await request(
                "/api/auth/logout",
                {},
                { Cookie: cookie }
            );

            assert.equal(response.status, 200);
            assert.match(
                response.headers.get("set-cookie"),
                /Expires=Thu, 01 Jan 1970/
            );

            const anonymous = await request("/api/auth/me");
            assert.equal(anonymous.response.status, 401);
        });

        await t.test("legacy CRUD endpoints are unmounted", async () => {
            const { response } = await request("/api/tasks");
            assert.equal(response.status, 404);
        });
    } finally {
        await User.deleteOne({ email });
        await new Promise((resolve) => server.close(resolve));
        await mongoose.disconnect();
    }
});

