import { useEffect, useRef } from "react";
export default function Dialog({ title, description, busy, onClose, children }) {
    const ref = useRef(null);
    useEffect(() => {
        const previous = document.activeElement;
        ref.current.showModal();
        return () => { if (previous instanceof HTMLElement) previous.focus(); };
    }, []);
    return <dialog ref={ref} className="product-dialog" aria-labelledby="dialog-title" aria-describedby="dialog-description" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
        <header className="dialog-heading"><div><span className="eyebrow">YOUR WORKSPACE</span><h2 id="dialog-title">{title}</h2></div><button type="button" className="quiet-button" aria-label="Close dialog" disabled={busy} onClick={onClose}>✕</button></header>
        <p id="dialog-description">{description}</p>{children}
    </dialog>;
}
