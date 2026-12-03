import { useState } from "react";
import { Link } from "react-router-dom";
import { dateKey, daysUntil, downloadFile, dueReminders, formatDate, money, renewalCalendar, useSubscriptions, useToday } from "../services/subscriptions";
import { DataState, ServiceLogo } from "./SubscriptionUI";
export default function ReminderCenter() {
    const { items, loading, error, refresh } = useSubscriptions();
    const today = dateKey(useToday());
    const reminders = dueReminders(items, today);
    const [open, setOpen] = useState(false);
    return <div className="reminder-center"><button className="reminder-trigger" aria-label={`Reminders: ${reminders.length} upcoming`} aria-expanded={open} aria-controls="reminder-inbox" onClick={() => setOpen(!open)}>◷ <span>Reminders</span>{!loading && !error && <b>{reminders.length}</b>}</button>
        {open && <section id="reminder-inbox" className="reminder-popover" aria-label="Renewal reminder inbox"><div className="section-heading"><div><span className="eyebrow">STAY ONE STEP AHEAD</span><h2>Your reminders</h2></div><button className="quiet-button" aria-label="Close reminders" onClick={() => setOpen(false)}>✕</button></div><DataState {...{ loading, error, refresh }} />
            {!loading && !error && <>{reminders.length ? <div className="reminder-list">{reminders.map((item) => <article key={item._id + item.date}><ServiceLogo {...item} /><div><strong>{item.name}</strong><p>{item.trialEndsOn === item.date ? "Trial ends" : "Renews"} {daysUntil(item.date, today) === 0 ? "today" : `in ${daysUntil(item.date, today)} days`} · {money(item.amount)}</p><small>{formatDate(item.date)}</small></div></article>)}</div> : <div className="reminder-empty"><span>✓</span><h3>You’re all caught up.</h3><p>No renewals are inside their reminder window.</p></div>}
            <p className="fine-print">Reminders appear here while you use the app. Choose notice periods in each service’s details. For alerts outside the app, import your renewal calendar into a calendar app that supports alarms.</p><div className="action-row"><button className="secondary-button" disabled={!items.some((item) => item.status === "active")} onClick={() => downloadFile(renewalCalendar(items, today), "text/calendar;charset=utf-8", "subscription-renewals.ics")}>Export calendar</button><Link to="/manage-subscriptions" className="text-link" onClick={() => setOpen(false)}>Edit reminders →</Link></div></>}
        </section>}
    </div>;
}
