"use client";

import { createContext, useContext, useEffect, useState } from "react";
import common from "./i18n/common";
import user from "./i18n/user";
import lawyer from "./i18n/lawyer";
import admin from "./i18n/admin";
import content from "./i18n/content";
import kase from "./i18n/case";
import join from "./i18n/join";
import appointments from "./i18n/appointments";
import type { Dict } from "./i18n/types";

export type Lang = "en" | "ms" | "zh";
export const LANGS: { id: Lang; label: string; long: string; locale: string }[] = [
  { id: "en", label: "EN", long: "English", locale: "en-MY" },
  { id: "ms", label: "BM", long: "Bahasa Melayu", locale: "ms-MY" },
  { id: "zh", label: "中文", long: "中文", locale: "zh-CN" },
];
const KEY = "mlk-lang";
const DICT: Dict = { ...common, ...user, ...lawyer, ...admin, ...content, ...kase, ...join, ...appointments };

let current: Lang = "en";

function fill(s: string, vars?: Record<string, string | number>) {
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : s;
}
/** Translate outside React (data helpers). Components should prefer `useI18n().t` so they re-render on change. */
export function tr(s: string, vars?: Record<string, string | number>, lang: Lang = current): string {
  const hit = lang === "en" ? undefined : DICT[s]?.[lang];
  return fill(hit ?? s, vars);
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (s: string, vars?: Record<string, string | number>) => string; locale: string };
const I18n = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (s, v) => fill(s, v), locale: "en-MY" });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    let l: Lang = "en";
    try {
      const saved = localStorage.getItem(KEY) as Lang | null;
      if (saved === "en" || saved === "ms" || saved === "zh") l = saved;
      else {
        const n = navigator.language.toLowerCase();
        l = n.startsWith("zh") ? "zh" : n.startsWith("ms") || n.startsWith("id") ? "ms" : "en";
      }
    } catch {}
    current = l;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLangState(l);
    document.documentElement.lang = l === "zh" ? "zh-Hans" : l;
  }, []);
  const setLang = (l: Lang) => {
    current = l;
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch {}
    document.documentElement.lang = l === "zh" ? "zh-Hans" : l;
  };
  const value: Ctx = { lang, setLang, t: (s, v) => tr(s, v, lang), locale: LANGS.find((x) => x.id === lang)!.locale };
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export const useI18n = () => useContext(I18n);
