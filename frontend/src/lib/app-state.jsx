import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/lib/i18n";
import { api } from "@/lib/api";
const Ctx = createContext(null);
export const MAX_COMPARE = 4;
// Theme, language and the compare tray are interface preferences, so they live in this browser only.
export function AppStateProvider({ children }) {
    const [theme, setTheme] = useState("light");
    const [lang, setLangState] = useState("en");
    const [compare, setCompare] = useState([]);
    useEffect(() => {
        setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
        const l = localStorage.getItem("stayplex-lang");
        if (l === "hi") {
            setLangState("hi");
            void i18n.changeLanguage("hi");
            document.documentElement.lang = "hi";
        }
        try {
            const c = JSON.parse(localStorage.getItem("stayplex-compare") ?? "[]");
            if (Array.isArray(c))
                setCompare(c.filter((x) => typeof x === "string").slice(0, MAX_COMPARE));
        }
        catch {
            /* ignore a corrupt value */
        }
    }, []);
    const toggleTheme = useCallback(() => {
        setTheme((t) => {
            const next = t === "dark" ? "light" : "dark";
            document.documentElement.classList.toggle("dark", next === "dark");
            localStorage.setItem("stayplex-theme", next);
            return next;
        });
    }, []);
    const setLang = useCallback((l) => {
        setLangState(l);
        void i18n.changeLanguage(l);
        document.documentElement.lang = l;
        localStorage.setItem("stayplex-lang", l);
    }, []);
    const toggleCompare = useCallback((id) => {
        setCompare((cur) => {
            let next = cur;
            if (cur.includes(id))
                next = cur.filter((x) => x !== id);
            else if (cur.length >= MAX_COMPARE)
                toast.error(`You can compare up to ${MAX_COMPARE} stays`);
            else
                next = [...cur, id];
            localStorage.setItem("stayplex-compare", JSON.stringify(next));
            return next;
        });
    }, []);
    const clearCompare = useCallback(() => {
        setCompare([]);
        localStorage.removeItem("stayplex-compare");
    }, []);
    const value = useMemo(() => ({ theme, toggleTheme, lang, setLang, compare, toggleCompare, clearCompare }), [theme, toggleTheme, lang, setLang, compare, toggleCompare, clearCompare]);
    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useAppState() {
    const v = useContext(Ctx);
    if (!v)
        throw new Error("useAppState must be used inside AppStateProvider");
    return v;
}
export function useUser() {
    const q = useQuery({ queryKey: ["session"], queryFn: async () => (await api("/auth/me")).data ?? null, retry: false });
    return { user: q.data ?? null, isPending: q.isPending };
}
/** Roles are read from the database, where only an administrator can grant them. */
export function useRoles() {
    const { user } = useUser();
    const q = useQuery({
        queryKey: ["roles", user?.id],
        enabled: !!user,
        queryFn: async () => {
            const { data, error } = await api("/me/roles");
            if (error)
                throw new Error(error.message);
            return (data ?? []).map((r) => r.role);
        },
    });
    const roles = q.data ?? [];
    return { isAdmin: roles.includes("admin"), isOwner: roles.includes("owner"), isLoading: q.isLoading };
}
export function useWishlist() {
    const { user } = useUser();
    const qc = useQueryClient();
    const key = ["wishlist", user?.id];
    const q = useQuery({
        queryKey: key,
        enabled: !!user,
        queryFn: async () => {
            const { data, error } = await api("/me/wishlist");
            if (error)
                throw new Error(error.message);
            return (data ?? []).map((r) => r.property_id);
        },
    });
    const ids = q.data ?? [];
    const toggle = async (propertyId) => {
        if (!user) {
            toast.error(i18n.t("common.signInFirst"));
            return;
        }
        const has = ids.includes(propertyId);
        const res = has
            ? await api("/me/wishlist/" + propertyId, "DELETE")
            : await api("/me/wishlist", "POST", { user_id: user.id, property_id: propertyId });
        if (res.error)
            toast.error(res.error.message);
        else
            toast.success(has ? "Removed from wishlist" : "Saved to wishlist");
        await qc.invalidateQueries({ queryKey: key });
    };
    return { ids, toggle, isLoading: q.isLoading, error: q.error };
}
