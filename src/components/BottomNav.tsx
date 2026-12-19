"use client";

import { useState } from "react";
import { FolderOpen, MessageCircle, LogOut, Moon, MoreHorizontal, Sun, Scale, UserRound, X } from "lucide-react";
import { Logo, Wordmark } from "./Logo";
import { useTheme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n";
import { LangSwitch } from "./LangSwitch";

export type Tab = string;
/** `group` titles a section in the desktop sidebar. `primary` items stay on the phone bar; the rest go under "More". */
export type NavItem = { id: string; label: string; icon: typeof Scale; group?: string; primary?: boolean };

export const USER_ITEMS: NavItem[] = [
  { id: "ai", label: "Ask AI", icon: MessageCircle },
  { id: "lawyers", label: "Lawyers", icon: Scale },
  { id: "consults", label: "My cases", icon: FolderOpen },
  { id: "account", label: "Account", icon: UserRound },
];

export function BottomNav({ tab, onChange, items = USER_ITEMS, badges = {}, who, onSignOut }: { tab: Tab; onChange: (t: Tab) => void; items?: NavItem[]; badges?: Record<string, number>; who?: { name: string; role: string }; onSignOut?: () => void }) {
  const { t } = useI18n();
  const [more, setMore] = useState(false);
  const { theme, choose } = useTheme();
  const dark = theme === "dark" || (theme === "system" && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const flip = () => choose(dark ? "light" : "dark");
  const split = items.some((i) => i.primary);
  const bar = split ? items.filter((i) => i.primary) : items;
  const rest = split ? items.filter((i) => !i.primary) : [];
  const restOn = rest.some((i) => i.id === tab);
  return (
    <>
      {more && (
        <div className="fixed inset-0 z-[70] flex items-end lg:hidden" role="dialog" aria-modal="true" aria-label={t("More")}>
          <div className="absolute inset-0 bg-black/45" style={{ animation: "fade-in .2s" }} onClick={() => setMore(false)} />
          <div className="relative w-full rounded-t-[28px] bg-surface p-5 pb-8" style={{ animation: "sheet-up .25s ease-out" }}>
            <div className="mb-3 flex items-center justify-between"><p className="font-display text-lg font-semibold">{t("More")}</p><button onClick={() => setMore(false)} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-user"><X size={18} /></button></div>
            <div className="grid grid-cols-3 gap-2">
              {rest.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => { setMore(false); onChange(id); }} className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-xs font-medium ${tab === id ? "border-accent bg-accent-soft text-accent" : "border-line"}`}><Icon size={20} />{t(label)}</button>
              ))}
            </div>
            <button onClick={flip} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-3 text-sm font-medium">{dark ? <Sun size={16} /> : <Moon size={16} />}{dark ? t("Light mode") : t("Dark mode")}</button>
            <div className="mt-2 flex justify-center"><LangSwitch full /></div>
            {onSignOut && <button onClick={onSignOut} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-line py-3 text-sm font-medium"><LogOut size={16} />{t("Sign out")}{who ? ` (${who.name})` : ""}</button>}
          </div>
        </div>
      )}
      {/* phone: bottom bar */}
      <nav
        aria-label="Main"
        className="grid shrink-0 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        style={{ gridTemplateColumns: `repeat(${bar.length + (rest.length ? 1 : 0)}, minmax(0, 1fr))` }}
      >
        {bar.map(({ id, label, icon: Icon }) => {
          const on = tab === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              aria-current={on ? "page" : undefined}
              className={`relative flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-medium ${on ? "text-accent" : "text-muted"}`}
            >
              {on && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-gold" />}
              <span className="relative"><Icon size={21} strokeWidth={on ? 2.2 : 1.7} />{!!badges[id] && <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-bg">{badges[id]}</span>}</span>
              {t(label)}
            </button>
          );
        })}
        {rest.length > 0 && (
          <button onClick={() => setMore(true)} className={`relative flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-medium ${restOn ? "text-accent" : "text-muted"}`}>
            {restOn && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-gold" />}
            <MoreHorizontal size={21} strokeWidth={restOn ? 2.2 : 1.7} />{t("More")}
          </button>
        )}
      </nav>

      {/* desktop: sidebar */}
      <nav aria-label="Main" className="rail hidden w-60 shrink-0 flex-col gap-0.5 overflow-y-auto px-3 py-6 lg:flex">
        <div className="mb-5 flex items-center gap-2.5 px-3">
          <Logo size={34} />
          <Wordmark size={21} />
        </div>
        {items.map(({ id, label, icon: Icon, group }, idx) => {
          const on = tab === id;
          return (
            <div key={id} className="contents">
              {group && group !== items[idx - 1]?.group && <p className={`px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40 ${idx ? "mt-3" : ""}`}>{t(group)}</p>}
            <button
              onClick={() => onChange(id)}
              aria-current={on ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium ${on ? "bg-white/12 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)]" : "text-white/65 hover:bg-white/8 hover:text-white"}`}
            >
              <Icon size={19} strokeWidth={on ? 2.2 : 1.8} />
              {t(label)}
              {!!badges[id] ? <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-[#0a1129]">{badges[id]}</span> : on && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />}
            </button>
            </div>
          );
        })}
        {who && onSignOut ? (
          <div className="sticky bottom-0 mt-auto border-t border-white/10 bg-[#0a1129] pt-3"><div className="px-2 pb-2"><LangSwitch dark /></div><div className="flex items-center gap-1">
            <div className="min-w-0 flex-1 px-2"><p className="truncate text-sm font-medium text-white">{who.name}</p><p className="text-[11px] capitalize text-white/50">{t(who.role)}</p></div>
            <button onClick={flip} aria-label={dark ? t("Switch to light mode") : t("Switch to dark mode")} title={dark ? t("Light mode") : t("Dark mode")} className="flex h-9 w-9 items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white">{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
            <button onClick={onSignOut} aria-label="Sign out" title="Sign out" className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-white/70 hover:bg-white/10 hover:text-white"><LogOut size={16} />{t("Sign out")}</button>
          </div></div>
        ) : <div className="mt-auto space-y-2 px-3"><LangSwitch dark /><p className="text-[11px] leading-snug text-white/50">{t("General information for Peninsular Malaysia. Not legal advice.")}</p></div>}
      </nav>
    </>
  );
}
