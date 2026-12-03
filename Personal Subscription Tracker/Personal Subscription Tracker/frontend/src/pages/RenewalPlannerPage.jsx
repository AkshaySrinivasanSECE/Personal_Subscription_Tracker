import { useState } from "react";
import { PageHeading, EmptyState } from "../components/PageUI";
import { AddSubscriptionLink, DataState, SubscriptionList } from "../components/SubscriptionUI";
import { dateKey, downloadFile, formatDate, money, renewalCalendar, upcomingRenewals, useSubscriptions, useToday } from "../services/subscriptions";
const RenewalPlannerPage = () => {
    const { items, loading, error, refresh } = useSubscriptions();
    const today = dateKey(useToday());
    const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12));
    const [selected, setSelected] = useState("");
    const [message, setMessage] = useState("");
    const start = dateKey(month);
    const last = new Date(month.getFullYear(), month.getMonth() + 1, 0, 12);
    const renewals = upcomingRenewals(items, start, dateKey(last));
    const offset = (month.getDay() + 6) % 7;
    const cells = Math.ceil((offset + last.getDate()) / 7) * 7;
    const move = (amount) => { setMonth(new Date(month.getFullYear(), month.getMonth() + amount, 1, 12)); setSelected(""); };
    const shown = selected ? renewals.filter((item) => item.date === selected) : renewals;
    const total = renewals.reduce((sum, item) => sum + item.amount, 0);
    return <>
        <PageHeading eyebrow="A CLEARER VIEW AHEAD" title="Fewer surprises ahead." description="See what’s due, keep trials in sight and plan your month."><div className="action-row"><button className="secondary-button" disabled={loading || !!error || !items.some((item) => item.status === "active")} onClick={() => { downloadFile(renewalCalendar(items, today), "text/calendar;charset=utf-8", "subscription-renewals.ics"); setMessage("Calendar exported for the next 12 months. Import it into your calendar app to enable its supported alarms. Re-export after changing a service."); }}>Export calendar</button><AddSubscriptionLink /></div></PageHeading>
        {message && <div className="success-banner" role="status">✓ {message}<button className="quiet-button" aria-label="Dismiss export message" onClick={() => setMessage("")}>✕</button></div>}
        <DataState {...{ loading, error, refresh }} />
        {!loading && !error && <div className="planner-summary"><div><span>THIS MONTH’S EXPECTED CHARGES</span><strong>{money(total)}</strong></div><div><strong>{renewals.length}</strong><span>scheduled renewals</span></div><div><strong>{renewals.filter((item) => item.trialEndsOn === item.date).length}</strong><span>trials ending</span></div><span className="calendar-key"><i /> Today <i className="trial-key" /> Trial ending</span></div>}
        <div className="planner-grid"><section className="panel calendar-panel"><div className="section-heading"><div><h2>Your renewal calendar</h2><p>{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p></div><div className="action-row"><button className="secondary-button" aria-label="Previous month" onClick={() => move(-1)}>←</button><button className="quiet-button" onClick={() => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1, 12)); setSelected(""); }}>Today</button><button className="secondary-button" aria-label="Next month" onClick={() => move(1)}>→</button></div></div>
            <div className="calendar-week">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day}>{day}</span>)}</div>
            <div className="calendar-days">{Array.from({ length: cells }, (_, index) => {
                const day = index - offset + 1;
                if (day < 1 || day > last.getDate()) return <div key={index} className="muted-day" />;
                const key = dateKey(new Date(month.getFullYear(), month.getMonth(), day, 12));
                const due = renewals.filter((item) => item.date === key);
                return <div key={index} className={[selected === key ? "selected-day" : "", key === today ? "today-cell" : ""].join(" ")}><button className="calendar-day-button" aria-label={`${formatDate(key)}, ${due.length} renewals${key === today ? ", today" : ""}`} aria-current={key === today ? "date" : undefined} aria-pressed={selected === key} onClick={() => setSelected(selected === key ? "" : key)}><strong>{day}</strong>{!loading && !error && <>{due.slice(0, 2).map((item) => <span className={item.trialEndsOn === key ? "calendar-sample trial-marker" : "calendar-sample"} key={item._id}>{item.name}</span>)}{due.length > 2 && <small>+{due.length - 2} more</small>}{!!due.length && <span className="calendar-daily-total">{money(due.reduce((sum, item) => sum + item.amount, 0))}</span>}</>}</button></div>;
            })}</div><p className="calendar-caption">Select any date for its charges. Past dates are projected from the current plan, not a payment history.</p>
        </section><section className="panel calendar-agenda"><div className="section-heading"><div><span className="eyebrow">YOUR AGENDA</span><h2>{selected ? formatDate(selected) : "This month’s renewals"}</h2></div>{selected && <button className="quiet-button" onClick={() => setSelected("")}>All dates</button>}</div>
            {!loading && !error && <><div className="agenda-total"><strong>{money(shown.reduce((sum, item) => sum + item.amount, 0))}</strong><span>{shown.length} expected charges</span></div>{shown.length ? <SubscriptionList items={shown} /> : <EmptyState title="A clear horizon" description="Nothing is scheduled here. Choose another date or add a service." />}</>}
        </section></div>
    </>;
};
export default RenewalPlannerPage;
