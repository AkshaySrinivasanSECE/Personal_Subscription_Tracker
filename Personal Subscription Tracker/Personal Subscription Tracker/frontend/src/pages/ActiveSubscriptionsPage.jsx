import { useState } from "react";
import { PageHeading, EmptyState } from "../components/PageUI";
import { AddSubscriptionLink, DataState, SubscriptionList } from "../components/SubscriptionUI";
import { categories, dateKey, isTrial, money, monthlyCost, nextRenewal, useSubscriptions, useToday } from "../services/subscriptions";
const ActiveSubscriptionsPage = () => {
    const { items, loading, error, refresh } = useSubscriptions();
    const today = dateKey(useToday());
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [cycle, setCycle] = useState("");
    const [sort, setSort] = useState("renewal");
    const [onlyTrials, setOnlyTrials] = useState(false);
    const active = items.filter((item) => item.status === "active");
    const filtered = active.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()) && (!category || item.category === category) && (!cycle || item.cycle === cycle) && (!onlyTrials || isTrial(item, today))).sort((a, b) => sort === "price" ? monthlyCost(b) - monthlyCost(a) : sort === "name" ? a.name.localeCompare(b.name) : (nextRenewal(a, today)?.date || "9999").localeCompare(nextRenewal(b, today)?.date || "9999"));
    const reset = () => { setQuery(""); setCategory(""); setCycle(""); setOnlyTrials(false); };
    return <>
        <PageHeading eyebrow="YOUR EVERYDAY ESSENTIALS" title="Good services. One clear view." description="Know what you’re paying for, and when it’s coming next."><AddSubscriptionLink /></PageHeading>
        <div className="library-summary"><div><strong>{active.length}</strong><span>active services</span></div><div><strong>{money(active.reduce((sum, item) => sum + monthlyCost(item), 0))}</strong><span>monthly equivalent, including trial prices</span></div><button className={onlyTrials ? "filter-chip selected" : "filter-chip"} aria-pressed={onlyTrials} onClick={() => setOnlyTrials(!onlyTrials)}>◷ Free trials <b>{active.filter((item) => isTrial(item, today)).length}</b></button></div>
        <section className="panel library-toolbar"><div className="filter-row"><input aria-label="Search subscriptions" placeholder="Search your services…" value={query} onChange={(event) => setQuery(event.target.value)} /><select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((value) => <option key={value}>{value}</option>)}</select><select aria-label="Billing cycle" value={cycle} onChange={(event) => setCycle(event.target.value)}><option value="">All billing cycles</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select><select aria-label="Sort subscriptions" value={sort} onChange={(event) => setSort(event.target.value)}><option value="renewal">Next renewal</option><option value="price">Highest monthly cost</option><option value="name">Name A–Z</option></select></div></section>
        <DataState {...{ loading, error, refresh }} />
        {!loading && !error && <><div className="results-heading"><p>{filtered.length} {filtered.length === 1 ? "service" : "services"} in view</p>{(query || category || cycle || onlyTrials) && <button className="quiet-button" onClick={reset}>Clear filters</button>}</div>{filtered.length ? <SubscriptionList items={filtered} cards /> : <section className="panel"><EmptyState title={active.length ? "No services match those filters" : "Make room for your essentials"} description={active.length ? "Try another name, category or billing cycle." : "Add your first subscription and see its price, next renewal and trial details here."}>{active.length ? <button className="secondary-button" onClick={reset}>Clear filters</button> : <AddSubscriptionLink />}</EmptyState></section>}</>}
    </>;
};
export default ActiveSubscriptionsPage;
