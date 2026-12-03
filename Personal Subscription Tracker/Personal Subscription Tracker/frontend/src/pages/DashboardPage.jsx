import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PageHeading, EmptyState } from "../components/PageUI";
import { AddSubscriptionLink, DataState, ServiceLogo, SubscriptionList } from "../components/SubscriptionUI";
import BudgetPanel from "../components/BudgetPanel";
import { addDays, categories, categoryColors, dateKey, daysUntil, formatDate, isTrial, money, monthlyCost, priceChange, upcomingRenewals, useSubscriptions, useToday } from "../services/subscriptions";
const DashboardPage = () => {
    const { user } = useAuth();
    const { items, loading, error, refresh } = useSubscriptions();
    const today = dateKey(useToday());
    const active = items.filter((item) => item.status === "active");
    const monthly = active.reduce((sum, item) => sum + monthlyCost(item), 0);
    const upcoming = upcomingRenewals(items, today, addDays(today, 29));
    const trials = active.filter((item) => isTrial(item, today));
    const increases = active.filter((item) => priceChange(item) > 0);
    const totals = categories.map((category) => ({ category, value: active.filter((item) => item.category === category).reduce((sum, item) => sum + monthlyCost(item), 0) })).filter((item) => item.value > 0).sort((a, b) => b.value - a.value);
    const [showAll, setShowAll] = useState(false);
    const segments = totals.map(({ category, value }, index) => { const start = totals.slice(0, index).reduce((sum, item) => sum + item.value, 0) / monthly * 100; return `${categoryColors[category]} ${start}% ${start + value / monthly * 100}%`; });
    return <>
        <PageHeading eyebrow="YOUR PERSONAL OVERVIEW" title={`Welcome back, ${user.name.split(" ")[0]}.`} description="Less guesswork. More clarity on what’s coming next."><AddSubscriptionLink /></PageHeading>
        <DataState {...{ loading, error, refresh }} />
        {!loading && !error && <>
            {!items.length && <section className="welcome-panel"><span className="welcome-symbol" aria-hidden="true">✦</span><div><span className="eyebrow">A FRESH START</span><h2>Meet your calmer subscription life.</h2><p>Add your first service to see your spending, plan for renewals and keep trials from becoming surprises.</p><div className="welcome-steps"><span>01 · Add a service</span><span>02 · Set your budget</span><span>03 · Stay ahead</span></div><AddSubscriptionLink /></div></section>}
            <div className="stats-grid product-stats">{[["Monthly equivalent", money(monthly), "Including prices after trials", "◈"], ["Active services", active.length, `${trials.length} on free trial`, "▦"], ["Next 30 days", money(upcoming.reduce((sum, item) => sum + item.amount, 0)), `${upcoming.length} expected charges`, "↗"], ["Projected annual cost", money(monthly * 12), "At your current plan prices", "◇"]].map(([label, value, note, icon]) => <section className="stat-card" key={label}><div className="row"><span>{label}</span><span className="stat-glyph" aria-hidden="true">{icon}</span></div><strong>{value}</strong><small>{note}</small></section>)}</div>
            <div className="dashboard-grid"><section className="panel"><div className="section-heading"><div><span className="eyebrow">WHERE IT GOES</span><h2>Spending by category</h2><p>Monthly equivalent · INR</p></div><span className="outline-badge">{active.length} services</span></div>
                {totals.length ? <div className="spending-breakdown"><div className="spending-donut" role="img" aria-label={`Monthly subscription spending ${money(monthly)}. ${totals.map((item) => item.category + ": " + money(item.value)).join("; ")}`} style={{ background: `conic-gradient(${segments.join(",")})` }}><div><small>MONTHLY</small><strong>{money(monthly)}</strong><span>{totals.length} categories</span></div></div><div className="spending-legend">{totals.map(({ category, value }) => <div key={category}><span className="category-dot" style={{ background: categoryColors[category] }} /><span>{category}<small>{Math.round(value / monthly * 100)}% of spending</small></span><strong>{money(value)}</strong></div>)}</div></div> : <EmptyState title="Your spending starts here" description="Add your first paid plan to see where your money goes." />}
            </section><BudgetPanel spending={monthly} /></div>
            <div className="dashboard-grid"><section className="panel"><div className="section-heading"><div><span className="eyebrow">ON YOUR HORIZON</span><h2>Upcoming charges</h2><p>The next 30 days, in order</p></div><Link className="text-link" to="/renewal-planner">View calendar →</Link></div>
                {upcoming.length ? <><div className="charge-timeline">{(showAll ? upcoming : upcoming.slice(0, 5)).map((item) => <div className="timeline-item" key={item._id + item.date}><span className="timeline-day">{daysUntil(item.date, today) === 0 ? "Today" : formatDate(item.date).split(" ").slice(0, 2).join(" ")}</span><ServiceLogo {...item} /><div><strong>{item.name}</strong><small>{item.trialEndsOn === item.date ? "Trial ends · first payment" : item.cycle + " renewal"}</small></div><strong>{money(item.amount)}</strong></div>)}</div>{upcoming.length > 5 && <button className="quiet-button" onClick={() => setShowAll(!showAll)}>{showAll ? "Show less" : `Show all ${upcoming.length} charges`}</button>}</> : <EmptyState title="Nothing due soon" description="Enjoy the breathing room. Upcoming charges will appear here." />}
            </section><section className="panel insights-panel"><span className="eyebrow">WORTH A LOOK</span><h2>Your subscription insights</h2><div className="insight-card"><span className="insight-icon">◷</span><div><h3>{trials.length ? `${trials.length} free ${trials.length === 1 ? "trial" : "trials"} in progress` : "Keep trials in sight"}</h3><p>{trials.length ? trials.map((item) => `${item.name} ends ${formatDate(item.trialEndsOn)}`).join(" · ") : "Add a trial end date and we’ll show you when paid billing begins."}</p><Link to="/manage-subscriptions" className="text-link">Manage trials →</Link></div></div><div className="insight-card"><span className="insight-icon">↗</span><div><h3>{increases.length ? `${increases.length} recorded price ${increases.length === 1 ? "increase" : "increases"}` : "Know when prices change"}</h3><p>{increases.length ? `${money(increases.reduce((sum, item) => sum + priceChange(item), 0))} more per month across the latest price updates.` : "Every price or billing-cycle update is recorded automatically in your service’s history."}</p><Link to="/manage-subscriptions" className="text-link">Review your services →</Link></div></div><p className="fine-print">Projections use your saved schedule. They don’t confirm payments or cancel provider billing.</p></section></div>
            <section className="panel"><div className="section-heading"><div><h2>Recently updated</h2><p>The latest changes in your library</p></div><Link className="text-link" to="/manage-subscriptions">Manage all →</Link></div>{items.length ? <SubscriptionList items={[...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)} /> : <EmptyState title="Ready when you are" description="Start with one service. Your overview will grow with you."><AddSubscriptionLink /></EmptyState>}</section>
        </>}
    </>;
};
export default DashboardPage;

