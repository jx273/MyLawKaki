"use client";

import { useEffect, useState } from "react";

export type ThemePref = "system" | "light" | "dark";
const KEY = "mlk-theme";

export function applyTheme(t: ThemePref) {
  const el = document.documentElement;
  if (t === "system") el.removeAttribute("data-theme");
  else el.setAttribute("data-theme", t);
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemePref>("system");
  useEffect(() => {
    const v = (localStorage.getItem(KEY) as ThemePref | null) ?? "system";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(v);
    const sync = () => setTheme((localStorage.getItem(KEY) as ThemePref | null) ?? "system");
    window.addEventListener("mlk-theme-change", sync);
    return () => window.removeEventListener("mlk-theme-change", sync);
  }, []);
  const choose = (t: ThemePref) => {
    setTheme(t);
    try { localStorage.setItem(KEY, t); } catch {}
    applyTheme(t);
    window.dispatchEvent(new Event("mlk-theme-change"));
  };
  return { theme, choose };
}

/** Runs before the first paint so the chosen theme does not flash. */
export const THEME_BOOT = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;
