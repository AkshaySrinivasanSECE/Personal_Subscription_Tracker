import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeading, EmptyState } from "../components/PageUI";
import { DataState, ServiceLogo, SubscriptionList } from "../components/SubscriptionUI";
import Dialog from "../components/Dialog";
import {
    categories,
    dateKey,
    downloadFile,
    services,
    subscriptionsCSV,
    subscriptionsChanged,
    useSubscriptions
} from "../services/subscriptions";
import api, { errorMessage } from "../services/api";
const blank = () => ({
    name: "",
    amount: "",
    category: "Entertainment",
    cycle: "monthly",
    renewalDate: dateKey(new Date()),
    status: "active",
    notes: "",
    trialEndsOn: "",
    reminderDays: 3,
    remindersEnabled: true,
    logoUrl: ""
});
const ManageSubscriptionsPage = () => {
    const { items, loading, error, refresh } = useSubscriptions();
    const [params, setParams] = useSearchParams();
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState(blank);
    const [busy, setBusy] = useState(false);
    const [logoFile, setLogoFile] = useState(null);
    const [removeLogo, setRemoveLogo] = useState(false);
    const [message, setMessage] = useState("");
    const [failure, setFailure] = useState("");
    const [deleting, setDeleting] = useState(null);
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("");
    const close = () => {
        setEditing(null);
        setParams({});
        setForm(blank());
        setLogoFile(null);
        setRemoveLogo(false);
        setFailure("");
    };
    const change = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
            ...(name === "trialEndsOn" && value ? { renewalDate: value } : {}),
            ...(name === "renewalDate" && current.trialEndsOn ? { trialEndsOn: value } : {})
        }));
    };
    const save = async (event) => {
        event.preventDefault();
        setBusy(true);
        setFailure("");
        setMessage("");
        try {
            const values = {
                ...form,
                amount: Number(form.amount),
                reminderDays: Number(form.reminderDays)
            };
            const response = editing
                ? await api.put("/subscriptions/" + editing, values)
                : await api.post("/subscriptions", values);
            const subscriptionId = response.data.subscription._id;
            if (!editing) setEditing(subscriptionId);
            if (removeLogo) await api.delete(`/subscriptions/${subscriptionId}/logo`);
            if (logoFile) {
                const upload = new FormData();
                upload.append("logo", logoFile);
                await api.post(`/subscriptions/${subscriptionId}/logo`, upload);
            }
            close();
            setMessage("Subscription saved. Your overview and reminders are up to date.");
            subscriptionsChanged();
            await refresh();
        } catch (err) {
            setFailure(errorMessage(err));
        } finally {
            setBusy(false);
        }
    };
    const remove = async () => {
        setBusy(true);
        setFailure("");
        setMessage("");
        try {
            await api.delete("/subscriptions/" + deleting._id);
            setDeleting(null);
            setMessage("Subscription removed from your tracker.");
            subscriptionsChanged();
            await refresh();
        } catch (err) {
            setFailure(errorMessage(err));
        } finally {
            setBusy(false);
        }
    };
    const edit = (item) => {
        setEditing(item._id);
        setParams({});
        setLogoFile(null);
        setRemoveLogo(false);
        setForm(
            Object.fromEntries(
                Object.entries(blank()).map(([key, fallback]) => [key, item[key] ?? fallback])
            )
        );
        setFailure("");
    };
    const chooseLogo = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setFailure("Choose a PNG, JPEG or WebP image.");
            event.target.value = "";
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setFailure("Logo images must be 5 MB or smaller.");
            event.target.value = "";
            return;
        }
        setLogoFile(file);
        setRemoveLogo(false);
        setFailure("");
    };
    const filtered = items.filter(
        (item) =>
            item.name.toLowerCase().includes(query.toLowerCase()) &&
            (!status || item.status === status)
    );
    const showForm = params.has("add") || !!editing;
    return (
        <>
            <PageHeading
                eyebrow="YOUR SUBSCRIPTION LIBRARY"
                title="Everything, in its place."
                description="A few details now. A clearer view of every recurring expense."
            >
                <div className="action-row">
                    <button
                        className="secondary-button"
                        disabled={loading || !!error || !items.length}
                        onClick={() => {
                            downloadFile(
                                "\uFEFF" + subscriptionsCSV(items),
                                "text/csv;charset=utf-8",
                                "subscriptions.csv"
                            );
                            setMessage("CSV exported with all your saved services.");
                        }}
                    >
                        Export CSV
                    </button>
                    <button
                        className="primary"
                        disabled={busy}
                        onClick={() => {
                            close();
                            setParams({ add: "1" });
                        }}
                    >
                        + Add subscription
                    </button>
                </div>
            </PageHeading>
            {message && (
                <div className="success-banner" role="status">
                    <span>✓</span>
                    {message}
                    <button
                        className="quiet-button"
                        aria-label="Dismiss message"
                        onClick={() => setMessage("")}
                    >
                        ✕
                    </button>
                </div>
            )}
            {failure && !showForm && !deleting && (
                <p className="notice error" role="alert">
                    {failure}
                </p>
            )}
            {showForm && (
                <Dialog
                    title={editing ? "Edit subscription" : "Add a subscription"}
                    description="All amounts are in INR. You stay in control of billing with your service provider."
                    busy={busy}
                    onClose={close}
                >
                    <form onSubmit={save} className="subscription-form">
                        {!editing && (
                            <div className="full-width service-suggestions">
                                <span className="field-caption">START WITH A SERVICE</span>
                                <div>
                                    {services.slice(0, 8).map((service) => (
                                        <button
                                            type="button"
                                            key={service.name}
                                            onClick={() =>
                                                setForm({
                                                    ...form,
                                                    name: service.name,
                                                    category: service.category
                                                })
                                            }
                                        >
                                            <ServiceLogo {...service} />
                                            <span>{service.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                        <label>
                            Service name
                            <input
                                autoFocus
                                name="name"
                                list="service-names"
                                placeholder="e.g. Spotify"
                                value={form.name}
                                onChange={change}
                                maxLength={100}
                                required
                            />
                            <datalist id="service-names">
                                {services.map((service) => (
                                    <option key={service.name} value={service.name} />
                                ))}
                            </datalist>
                        </label>
                        <label>
                            {form.trialEndsOn
                                ? "Price after trial (INR)"
                                : "Price per billing cycle (INR)"}
                            <input
                                name="amount"
                                type="number"
                                min="0"
                                max="10000000"
                                step="100"
                                placeholder="0.00"
                                value={form.amount}
                                onChange={change}
                                required
                            />
                        </label>
                        <label>
                            Category
                            <select name="category" value={form.category} onChange={change}>
                                {categories.map((value) => (
                                    <option key={value}>{value}</option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Billing cycle
                            <select name="cycle" value={form.cycle} onChange={change}>
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                        </label>
                        <label>
                            {form.trialEndsOn ? "First charge date" : "Next billing date"}
                            <input
                                name="renewalDate"
                                type="date"
                                min="2000-01-01"
                                max="2100-12-31"
                                value={form.renewalDate}
                                onChange={change}
                                required
                            />
                            <small>Future renewals follow this day each cycle.</small>
                        </label>
                        <label>
                            Status
                            <select name="status" value={form.status} onChange={change}>
                                {["active", "paused", "cancelled"].map((value) => (
                                    <option key={value}>{value}</option>
                                ))}
                            </select>
                            <small>
                                Paused and cancelled services don’t count toward spending.
                            </small>
                        </label>
                        <label>
                            Free trial ends (optional)
                            <input
                                name="trialEndsOn"
                                type="date"
                                min="2000-01-01"
                                max="2100-12-31"
                                value={form.trialEndsOn}
                                onChange={change}
                            />
                            <small>The trial end date is also the first charge date.</small>
                        </label>
                        <label>
                            Remind me before renewal
                            <select
                                name="reminderDays"
                                value={form.reminderDays}
                                onChange={change}
                                disabled={!form.remindersEnabled}
                            >
                                {[...new Set([0, 1, 3, 7, 14, 30, Number(form.reminderDays)])]
                                    .sort((a, b) => a - b)
                                    .map((days) => (
                                        <option value={days} key={days}>
                                            {days === 0 ? "On the day" : `${days} days before`}
                                        </option>
                                    ))}
                            </select>
                            <span className="checkbox-label">
                                <input
                                    name="remindersEnabled"
                                    type="checkbox"
                                    checked={form.remindersEnabled}
                                    onChange={change}
                                />
                                Enable in-app and calendar reminders
                            </span>
                        </label>
                        <label className="full-width">
                            Notes (optional)
                            <textarea
                                name="notes"
                                placeholder="Plan details or anything you want to remember"
                                value={form.notes}
                                onChange={change}
                                maxLength={1000}
                                rows={2}
                            />
                        </label>
                        <label className="full-width">
                            Service logo (optional)
                            {form.logoUrl && !removeLogo && (
                                <span className="logo-upload-current">
                                    <ServiceLogo name={form.name || "Service"} category={form.category} logoUrl={form.logoUrl} />
                                    Current logo
                                    <button
                                        type="button"
                                        className="quiet-button danger-text"
                                        onClick={() => {
                                            setRemoveLogo(true);
                                            setLogoFile(null);
                                        }}
                                    >
                                        Remove logo
                                    </button>
                                </span>
                            )}
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={chooseLogo}
                            />
                            <small>{logoFile ? logoFile.name : "PNG, JPEG or WebP, up to 5 MB."}</small>
                        </label>
                        {failure && (
                            <p className="notice error full-width" role="alert">
                                {failure}
                            </p>
                        )}
                        <div className="dialog-footer full-width">
                            <span>Your data is private to your account.</span>
                            <div className="action-row">
                                <button
                                    type="button"
                                    className="secondary-button"
                                    disabled={busy}
                                    onClick={close}
                                >
                                    Cancel
                                </button>
                                <button className="primary" disabled={busy}>
                                    {busy ? "Saving…" : "Save subscription"}
                                </button>
                            </div>
                        </div>
                    </form>
                </Dialog>
            )}
            {deleting && (
                <Dialog
                    title={`Remove ${deleting.name}?`}
                    description="This removes the record and its price history permanently. It does not cancel billing with your provider."
                    busy={busy}
                    onClose={() => {
                        setDeleting(null);
                        setFailure("");
                    }}
                >
                    {failure && (
                        <p className="notice error" role="alert">
                            {failure}
                        </p>
                    )}
                    <div className="dialog-footer">
                        <button
                            className="secondary-button"
                            disabled={busy}
                            onClick={() => setDeleting(null)}
                        >
                            Keep subscription
                        </button>
                        <button className="danger-button" disabled={busy} onClick={remove}>
                            {busy ? "Removing…" : "Remove subscription"}
                        </button>
                    </div>
                </Dialog>
            )}
            <section className="panel">
                <div className="section-heading">
                    <div>
                        <h2>
                            Manage subscriptions <span className="count-pill">{items.length}</span>
                        </h2>
                        <p>Your full library, including paused and cancelled plans</p>
                    </div>
                </div>
                <div className="filter-row">
                    <input
                        aria-label="Search all subscriptions"
                        placeholder="Search your library…"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                    <select
                        aria-label="Filter by status"
                        value={status}
                        onChange={(event) => setStatus(event.target.value)}
                    >
                        <option value="">All statuses</option>
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                    <button className="quiet-button" onClick={refresh} disabled={loading}>
                        Refresh
                    </button>
                </div>
                <DataState {...{ loading, error, refresh }} />
                {!loading &&
                    !error &&
                    (filtered.length ? (
                        <SubscriptionList
                            items={filtered}
                            actions={(item) => (
                                <div className="action-row record-actions">
                                    <button
                                        className="secondary-button"
                                        disabled={busy}
                                        onClick={() => edit(item)}
                                    >
                                        Edit details
                                    </button>
                                    <button
                                        className="quiet-button danger-text"
                                        disabled={busy}
                                        onClick={() => setDeleting(item)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            )}
                        />
                    ) : (
                        <EmptyState
                            title={
                                items.length
                                    ? "No matches just yet"
                                    : "Your first step toward fewer surprises"
                            }
                            description={
                                items.length
                                    ? "Try a different service name or status."
                                    : "Add a service you use. We’ll organize its cost, project renewals and help you stay ahead."
                            }
                        >
                            {!items.length && (
                                <button className="primary" onClick={() => setParams({ add: "1" })}>
                                    + Add your first subscription
                                </button>
                            )}
                        </EmptyState>
                    ))}
            </section>
        </>
    );
};
export default ManageSubscriptionsPage;
