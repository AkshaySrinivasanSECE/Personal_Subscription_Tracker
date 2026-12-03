import Icon from "./Icon";

export const PageHeading = ({
    eyebrow = "YOUR WORKSPACE",
    title,
    description,
    children
}) => {
    return (
        <div className="page-heading">
            <div>
                <span className="eyebrow">{eyebrow}</span>
                <h1>{title}</h1>
                <p>{description}</p>
            </div>
            {children}
        </div>
    );
};

export const EmptyState = ({ icon = "card", title, description, children }) => {
    return (
        <div className="empty-state">
            <span className="empty-icon">
                <Icon name={icon} size={30} />
            </span>
            <h2>{title}</h2>
            <p>{description}</p>
            {children}
        </div>
    );
};


