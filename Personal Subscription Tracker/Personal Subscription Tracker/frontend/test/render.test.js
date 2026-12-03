import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

test("frontend pages render with the real Vite JSX pipeline", async (t) => {
    const vite = await createServer({
        server: { middlewareMode: true },
        appType: "custom"
    });

    try {
        const { AuthContext } = await vite.ssrLoadModule("/src/context/AuthContext.jsx");

        const auth = {
            user: {
                name: "Alex Morgan",
                email: "alex@example.com"
            },
            isAuthenticated: true,
            loading: false,
            logout: async () => {},
            login: async () => {},
            register: async () => {}
        };

        const render = (Component, value = auth, route = "/dashboard") => {
            return renderToStaticMarkup(
                React.createElement(
                    MemoryRouter,
                    { initialEntries: [route] },
                    React.createElement(
                        AuthContext.Provider,
                        { value },
                        React.createElement(Component)
                    )
                )
            );
        };

        const { occurrences } = await vite.ssrLoadModule("/src/services/subscriptions.js");
        await t.test("renewals preserve month-end and leap-day anchors", () => {
            const monthly = { status: "active", renewalDate: "2026-01-31", cycle: "monthly" };
            assert.deepEqual(occurrences(monthly, "2026-02-01", "2026-03-31").map((item) => item.date), ["2026-02-28", "2026-03-31"]);
            assert.deepEqual(occurrences({ ...monthly, status: "paused" }, "2026-02-01", "2026-03-31"), []);
            assert.deepEqual(occurrences({ ...monthly, cycle: "yearly", renewalDate: "2024-02-29" }, "2025-01-01", "2028-12-31").map((item) => item.date), ["2025-02-28", "2026-02-28", "2027-02-28", "2028-02-29"]);
        });
        const pages = [
            ["DashboardPage", "Welcome back, Alex."],
            ["ActiveSubscriptionsPage", "Good services. One clear view."],
            ["ManageSubscriptionsPage", "Manage subscriptions"],
            ["RenewalPlannerPage", "Your renewal calendar"]
        ];

        for (const [page, expected] of pages) {
            await t.test(page + " renders content and loading state", async () => {
                const { default: Page } = await vite.ssrLoadModule(
                    "/src/pages/" + page + ".jsx"
                );

                const html = render(Page);

                assert.ok(html.includes(expected));
                assert.ok(html.includes("Loading subscriptions"));
                assert.equal(html.includes("Pulse Work AI"), false);
            });
        }

        await t.test("subscription cards show price history, trial details and renewal labels", async () => {
            const { SubscriptionList } = await vite.ssrLoadModule("/src/components/SubscriptionUI.jsx");
            const Card = () => React.createElement(SubscriptionList, { cards: true, items: [{ _id: "sample", name: "Spotify", category: "Entertainment", cycle: "monthly", amount: 199, status: "active", renewalDate: "2099-01-01", trialEndsOn: "2099-01-01", priceHistory: [{ amount: 149, cycle: "monthly", recordedAt: "2026-01-01" }, { amount: 199, cycle: "monthly", recordedAt: "2026-02-01" }] }] });
            const html = render(Card);
            for (const text of ["Spotify", "Free trial", "Price history", "increase", "subscription-card"]) assert.ok(html.includes(text));
        });
        await t.test("add dialog has service suggestions, trial and reminder controls", async () => {
            const { default: Page } = await vite.ssrLoadModule("/src/pages/ManageSubscriptionsPage.jsx");
            const html = render(Page, auth, "/manage-subscriptions?add=1");
            for (const text of ["<dialog", "Spotify", 'name="trialEndsOn"', 'name="reminderDays"', 'name="remindersEnabled"', "Save subscription"]) assert.ok(html.includes(text));
        });
        await t.test("login has labeled fields and registration link", async () => {
            const { default: Page } = await vite.ssrLoadModule("/src/pages/LoginPage.jsx");
            const html = render(Page);

            assert.ok(html.includes('for="email"'));
            assert.ok(html.includes('name="password"'));
            assert.ok(html.includes('href="/register"'));
            assert.equal(html.includes('name="confirmPassword"'), false);
        });

        await t.test("signup has four fields and login link", async () => {
            const { default: Page } = await vite.ssrLoadModule("/src/pages/RegisterPage.jsx");
            const html = render(Page);

            for (const field of ["name", "email", "password", "confirmPassword"]) {
                assert.ok(html.includes('name="' + field + '"'));
            }

            assert.ok(html.includes('href="/login"'));
        });

        await t.test("sidebar has module links and current route highlighting", async () => {
            const { default: Sidebar } = await vite.ssrLoadModule("/src/components/Sidebar.jsx");
            const html = render(Sidebar, auth, "/active-subscriptions");

            const paths = [
                "/dashboard",
                "/active-subscriptions",
                "/manage-subscriptions",
                "/renewal-planner"
            ];

            for (const path of paths) {
                assert.ok(html.includes('href="' + path + '"'));
            }

            assert.match(
                html,
                /aria-current="page"[^>]*class="nav-item active"[^>]*href="\/active-subscriptions"/
            );
        });

        await t.test("route guards wait for authentication", async () => {
            for (const path of ["ProtectedRoute", "PublicRoute"]) {
                const { default: Guard } = await vite.ssrLoadModule(
                    "/src/router/" + path + ".jsx"
                );

                assert.ok(
                    render(Guard, { loading: true }).includes("Opening your workspace")
                );
            }
        });
    } finally {
        await vite.close();
    }
});




