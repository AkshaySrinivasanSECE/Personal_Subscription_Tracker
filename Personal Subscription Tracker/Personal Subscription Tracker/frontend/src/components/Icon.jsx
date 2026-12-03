const paths = {
    grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    card: "M3 5h18v14H3z M3 10h18 M7 15h3",
    sliders: "M4 7h16 M4 17h16 M8 4v6 M16 14v6",
    calendar: "M4 5h16v16H4z M8 3v4 M16 3v4 M4 11h16 M8 15h2 M14 15h2",
    chart: "M4 3v17h17 M8 15l4-5 4 2 5-7",
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2",
    logout: "M9 4H4v16h5 M12 12h9 M17 8l4 4-4 4",
    menu: "M4 6h16 M4 12h16 M4 18h16",
    search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6",
    shield: "M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M8 12l3 3 5-6",
    plus: "M12 5v14 M5 12h14"
};

const Icon = ({ name = "card", size = 22 }) => {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={paths[name] || paths.card} />
        </svg>
    );
};

export default Icon;

