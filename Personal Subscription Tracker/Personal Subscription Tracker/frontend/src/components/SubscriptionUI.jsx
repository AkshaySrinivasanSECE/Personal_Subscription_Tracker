import { Link } from "react-router-dom";
import { categoryColors, services, dateKey, daysUntil, formatDate, isTrial, money, nextRenewal, priceChange, useToday } from "../services/subscriptions";
export const DataState = ({ loading, error, refresh }) => <>
    {loading && <div role="status" aria-label="Loading subscriptions" className="loading-skeleton"><span className="sr-only">Loading subscriptions…</span>{[1, 2, 3].map((key) => <div className="skeleton-row" key={key}><i /><div><span /><span /></div><b /></div>)}</div>}
    {error && <div className="notice error" role="alert"><strong>We couldn’t load your workspace.</strong><p>{error}</p><button onClick={refresh}>Try again</button></div>}
</>;
export const AddSubscriptionLink = () => <Link className="primary" to="/manage-subscriptions?add=1">+ Add subscription</Link>;
export const ServiceLogo = ({ name, category, logoUrl }) => {
    const service = services.find((item) => item.name.toLowerCase() === name.toLowerCase());
    return <span className="service-logo" aria-hidden="true" style={{ background: service?.color || categoryColors[category] || "#718096" }}>{logoUrl ? <img src={logoUrl} alt="" /> : service?.mark || name.slice(0, 2).toUpperCase()}</span>;
};
export const SubscriptionList = ({ items, actions, cards = false }) => {
    const today = dateKey(useToday());
    return <div className={cards ? "subscription-card-grid" : "subscription-list"}>
        {items.map((item) => {
            const next = item.date ? item : nextRenewal(item, today);
            const days = next ? daysUntil(next.date, today) : null;
            const trial = isTrial(item, today);
            const change = priceChange(item);
            return <article className={cards ? "subscription-card" : "subscription-row"} key={item._id + (item.date || "")}>
                <div className="service-identity"><ServiceLogo name={item.name} category={item.category} logoUrl={item.logoUrl} /><div><h3>{item.name}</h3><span className="category-label" style={{ color: categoryColors[item.category] }}>{item.category}</span></div><span className={`status-pill ${trial ? "trial" : item.status}`}>{trial ? "Free trial" : item.status}</span></div>
                <div className="service-billing"><strong>{money(item.amount)}<small> / {item.cycle === "yearly" ? "year" : "month"}</small></strong><span className={days !== null && days <= 3 ? "renewal-label urgent" : "renewal-label"}>{next ? (item.trialEndsOn === next.date ? "Trial ends" : "Renews") + (days === 0 ? " today" : days === 1 ? " tomorrow" : ` in ${days} days`) : "Billing " + item.status}</span>{next && <small>{formatDate(next.date)}</small>}</div>
                {change !== 0 && <p className={change > 0 ? "price-delta increase" : "price-delta"}>{change > 0 ? "↑" : "↓"} {money(Math.abs(change))} / month {change > 0 ? "increase" : "decrease"} since last price update</p>}
                {item.notes && <p className="subscription-notes">{item.notes}</p>}
                {actions?.(item)}
                {!!item.priceHistory?.length && <details className="price-history"><summary>Price history <span>{item.priceHistory.length} {item.priceHistory.length === 1 ? "record" : "records"}</span></summary><ol>{[...item.priceHistory].reverse().map((entry, index) => <li key={index}><span>{new Date(entry.recordedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span><strong>{money(entry.amount)} / {entry.cycle === "yearly" ? "year" : "month"}</strong></li>)}</ol></details>}
            </article>;
        })}
    </div>;
};
