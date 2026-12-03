import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "./api";
export * from "./subscriptionUtils";
export const subscriptionsChanged = () => window.dispatchEvent(new Event("subscriptions:changed"));
export const useSubscriptions = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const refresh = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            setItems((await api.get("/subscriptions")).data.subscriptions);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => {
        const controller = new AbortController();
        const load = () =>
            api
                .get("/subscriptions", { signal: controller.signal })
                .then((response) => {
                    setItems(response.data.subscriptions);
                    setError("");
                })
                .catch((err) => {
                    if (!controller.signal.aborted) setError(errorMessage(err));
                })
                .finally(() => {
                    if (!controller.signal.aborted) setLoading(false);
                });
        load();
        window.addEventListener("subscriptions:changed", load);
        window.addEventListener("focus", load);
        const timer = setInterval(load, 60000);
        return () => {
            controller.abort();
            clearInterval(timer);
            window.removeEventListener("subscriptions:changed", load);
            window.removeEventListener("focus", load);
        };
    }, []);
    return { items, loading, error, refresh };
};
export const useToday = () => {
    const [today, setToday] = useState(() => new Date());
    useEffect(() => {
        const timer = setInterval(() => setToday(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);
    return today;
};
