import { useEffect, useState } from "react";
import api, { errorMessage } from "../services/api";
import { money } from "../services/subscriptions";
export default function BudgetPanel({ spending }) {
    const [budget, setBudget] = useState(null);
    const [draft, setDraft] = useState("");
    const [editing, setEditing] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const load = () =>
        api
            .get("/preferences")
            .then(({ data }) => {
                setBudget(data.monthlyBudget);
                setDraft(String(data.monthlyBudget || ""));
                setError("");
            })
            .catch((err) => setError(errorMessage(err)));
    useEffect(() => {
        const controller = new AbortController();
        api.get("/preferences", { signal: controller.signal })
            .then(({ data }) => {
                setBudget(data.monthlyBudget);
                setDraft(String(data.monthlyBudget || ""));
            })
            .catch((err) => {
                if (!controller.signal.aborted) setError(errorMessage(err));
            });
        return () => controller.abort();
    }, []);
    const save = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        setMessage("");
        try {
            const { data } = await api.put("/preferences", {
                monthlyBudget: draft === "" ? 0 : Number(draft)
            });
            setBudget(data.monthlyBudget);
            setEditing(false);
            setMessage(data.monthlyBudget ? "Monthly budget saved." : "Budget removed.");
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    };
    const over = budget > 0 && spending > budget;
    return (
        <section className={`panel budget-panel ${over ? "over-budget" : ""}`}>
            <div className="section-heading">
                <div>
                    <span className="eyebrow">A LITTLE ROOM TO BREATHE</span>
                    <h2>Your monthly budget</h2>
                </div>
                {budget !== null && (
                    <button
                        className="quiet-button"
                        onClick={() => {
                            setEditing(!editing);
                            setDraft(String(budget || ""));
                            setMessage("");
                        }}
                    >
                        {editing ? "Close" : budget ? "Edit budget" : "Set a budget"}
                    </button>
                )}
            </div>
            {error && (
                <div role="alert" className="notice error">
                    {error}
                    {budget === null && <button onClick={load}>Try again</button>}
                </div>
            )}
            {message && (
                <p role="status" className="budget-success">
                    {message}
                </p>
            )}
            {budget === null && !error && <p role="status">Loading budget…</p>}
            {editing && (
                <form className="budget-form" onSubmit={save}>
                    <label htmlFor="monthly-budget">Monthly limit (INR)</label>
                    <div className="action-row">
                        <input
                            id="monthly-budget"
                            autoFocus
                            type="number"
                            min="0"
                            max="10000000"
                            step="0.01"
                            placeholder="e.g. 2500"
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                        />
                        <button className="primary" disabled={busy}>
                            {busy ? "Saving…" : "Save budget"}
                        </button>
                    </div>
                    <small>Enter 0 or leave blank to remove the limit.</small>
                </form>
            )}
            {!!budget && (
                <>
                    <div className="budget-amount">
                        <strong>{money(spending)}</strong>
                        <span>of {money(budget)} / month</span>
                    </div>
                    <progress
                        value={Math.min(spending, budget)}
                        max={budget}
                        aria-label="Monthly subscription budget used"
                    />
                    <div className="row">
                        <span className={over ? "danger-text" : "budget-success"}>
                            {over
                                ? money(spending - budget) + " over budget"
                                : money(budget - spending) + " left in your budget"}
                        </span>
                        <strong>{Math.round((spending / budget) * 100)}% used</strong>
                    </div>
                    <p>
                        Based on monthly equivalent costs, including the paid price of trials.
                        Annual plans are divided by 12.
                    </p>
                </>
            )}
            {budget === 0 && !editing && (
                <div className="budget-empty">
                    <strong>Make space for what matters.</strong>
                    <p>
                        Set a monthly limit and see how your subscriptions fit. You can change it at
                        any time.
                    </p>
                </div>
            )}
        </section>
    );
}
