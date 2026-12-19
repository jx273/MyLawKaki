"use client";

import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Check, ChevronLeft, Layers, MapPin, Newspaper, Search, Send, Star } from "lucide-react";
import { AREAS, type Lawyer } from "@/lib/lawyers";
import { useStored } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { useUi } from "@/lib/ui";
import { useDirectory } from "@/lib/directory";
import { BellButton } from "./Bell";
import { LawyerJoin } from "./LawyerJoin";

export type LawyerView =
  | { name: "list" }
  | { name: "detail"; id: string }
  | { name: "book"; id: string }
  | { name: "apply"; ids: string[] }
  | { name: "chat"; id: string };

export function initials(n: string) {
  return n.split(" ").slice(0, 2).map((p) => p[0]).join("");
}

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-display font-semibold text-accent ring-1 ring-gold/40"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  );
}

export function PageHeader({ title, onBack, right, bell, laws }: { title: string; onBack?: () => void; right?: React.ReactNode; bell?: boolean; laws?: boolean }) {
  const { t } = useI18n();
  const { openLaws } = useUi();
  return (
    <header className="flex h-14 shrink-0 items-center gap-1 glass border-b border-line/60 px-2 pt-[env(safe-area-inset-top)] sm:px-4">
      {onBack ? (
        <button onClick={onBack} aria-label={t("Back")} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-user">
          <ChevronLeft size={24} />
        </button>
      ) : (
        <span className="w-2" />
      )}
      <h1 className="flex-1 truncate font-display text-[22px] font-semibold">{t(title)}</h1>
      {right}
      {bell && <BellButton />}
      {laws && (
        <button
          onClick={openLaws}
          aria-label={t("Law updates")}
          className="ml-0.5 inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1.5 text-xs font-medium hover:border-accent"
        >
          <Newspaper size={14} className="text-gold" />
          <span>{t("Laws")}</span>
        </button>
      )}
    </header>
  );
}

function Card({
  l,
  onOpen,
  match,
  featured,
  multiMode,
  selected,
  onToggleSelect,
  contacted,
}: {
  l: Lawyer;
  onOpen: () => void;
  match?: boolean;
  featured?: boolean;
  multiMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  contacted?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div
      className={`card relative w-full rounded-2xl p-3 text-left transition ${
        selected ? "border-accent ring-2 ring-accent/25" : "hover:border-accent hover:shadow-md"
      }`}
    >
      <div className="flex items-start gap-3">
        {multiMode && (
          <button
            type="button"
            onClick={onToggleSelect}
            aria-label={selected ? t("Deselect {name}", { name: l.name }) : t("Select {name}", { name: l.name })}
            aria-pressed={selected}
            disabled={contacted}
            className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
              selected ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface"
            }`}
          >
            {selected && <Check size={14} strokeWidth={3} />}
          </button>
        )}
        <button
          type="button"
          onClick={multiMode && !contacted ? onToggleSelect : onOpen}
          className="min-w-0 flex-1 text-left"
        >
          <div className="flex gap-3">
            <Avatar name={l.name} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate font-semibold">{l.name}</p>
                <BadgeCheck size={16} className="shrink-0 text-accent" aria-label={t("Verified")} />
                {featured && !match && <span className="ml-auto shrink-0 rounded-full bg-user px-2 py-0.5 text-[11px] font-medium text-muted">{t("Featured")}</span>}
                {match && <span className="ml-auto shrink-0 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold">{t("Fits your case")}</span>}
              </div>
              <p className="truncate text-sm text-muted">{l.firm}</p>
              <p className="mt-1 flex items-center gap-3 text-xs text-muted">
                <span className="flex items-center gap-1"><Star size={12} className="fill-current text-gold" />{l.rating} ({l.reviews})</span>
                <span className="flex items-center gap-1"><MapPin size={12} />{l.location}</span>
              </p>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted">
            {l.areas.map((area) => <span key={area}>{t(area)}</span>)}
            {contacted && <span className="font-semibold text-accent">{t("Already contacted")}</span>}
          </div>
        </button>
      </div>
      {multiMode && (
        <div className="mt-2 flex justify-end">
          <button type="button" onClick={onOpen} className="text-xs font-medium text-accent hover:underline">
            {t("View profile & reviews")}
          </button>
        </div>
      )}
    </div>
  );
}

export function LawyersList({
  onOpen,
  onApplyMultiple,
  targetCaseTitle,
  targetCaseCategory,
  contactedIds,
  onClearTargetCase,
}: {
  onOpen: (id: string) => void;
  onApplyMultiple: (ids: string[]) => void;
  targetCaseTitle?: string;
  targetCaseCategory?: string;
  contactedIds: string[];
  onClearTargetCase?: () => void;
}) {
  const { t } = useI18n();
  const { verified } = useDirectory();
  const [q, setQ] = useState("");
  const [area, setArea] = useState("All");
  const [sort, setSort] = useState<"fit" | "name">("fit");
  const [join, setJoin] = useState(false);
  const [multiMode, setMultiMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [featured] = useStored<Record<string, number>>("mlk-featured", {});
  const [now, setNow] = useState(0);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setNow(Date.now()), []);
  const cat = targetCaseCategory === "Unpaid wages" || targetCaseCategory === "Dismissal" || targetCaseCategory === "Contracts" ||
    targetCaseCategory === "Overtime and leave" || targetCaseCategory === "Workplace disputes" ? targetCaseCategory : undefined;
  const toggleSelect = (id: string) => {
    if (contactedIds.includes(id)) return;
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((selected) => selected !== id) : prev.length < 3 ? [...prev, id] : prev);
  };
  const eligible = selectedIds.filter((id) => !contactedIds.includes(id) && verified.some((lawyer) => lawyer.id === id));
  const list = useMemo(
    () =>
      verified
        .filter(
          (l) =>
            (area === "All" || l.areas.includes(area)) &&
            (q.trim() === "" || `${l.name} ${l.firm} ${l.location} ${l.areas.join(" ")}`.toLowerCase().includes(q.toLowerCase())),
        )
        .sort((a, b) => {
          const fa = (featured[a.id] ?? 0) > now, fb = (featured[b.id] ?? 0) > now;
          if (sort === "name") return a.name.localeCompare(b.name);
          const fit = (l: Lawyer) => (cat && l.areas.includes(cat) ? 1 : 0);
          if (sort === "fit" && fit(b) !== fit(a)) return fit(b) - fit(a);
          if (fa !== fb) return fb ? 1 : -1;
          return a.name.localeCompare(b.name);
        }),
    [q, area, verified, sort, cat, featured, now],
  );
  return (
    <div className="relative flex h-full flex-col">
      <PageHeader
        bell
        laws
        title={t("Find a lawyer")}
        right={
          <button
            onClick={() => {
              setMultiMode((v) => !v);
              if (multiMode) setSelectedIds([]);
            }}
            className={`mr-1 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium ${
              multiMode ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface hover:border-accent"
            }`}
          >
            <Layers size={13} />
            {multiMode ? t("Done selecting") : t("Apply multiple")}
          </button>
        }
      />

      {/* Full-height scrollable area so mobile users have a generous scrolling space */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-2">
        <div className="mx-auto max-w-3xl">
          {targetCaseTitle && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs">
              <p className="min-w-0 flex-1">
                <span className="font-semibold text-accent">{t("Finding lawyers for case:")}</span>{" "}
                <span className="font-medium text-fg">{t(targetCaseTitle)}</span>
              </p>
              {onClearTargetCase && (
                <button onClick={onClearTargetCase} className="shrink-0 font-semibold text-accent underline">
                  {t("Clear")}
                </button>
              )}
            </div>
          )}

          <label className="flex items-center gap-2 card rounded-full px-4 py-2.5 focus-within:border-accent">
            <Search size={18} className="text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search name, firm, or city")} aria-label={t("Search lawyers")} className="flex-1 bg-transparent text-base outline-none placeholder:text-muted" />
          </label>
          <div className="my-2 flex items-center gap-2">
            <select aria-label={t("Practice area")} className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-2 py-2 text-xs" value={area} onChange={(event) => setArea(event.target.value)}>
              {AREAS.map((item) => <option key={item} value={item}>{t(item === "All" ? "All practice areas" : item)}</option>)}
            </select>
            <select aria-label={t("Sort lawyers")} className="rounded-xl border border-line bg-surface px-2 py-2 text-xs" value={sort} onChange={(event) => setSort(event.target.value as "fit" | "name")}>
              <option value="fit">{t(cat ? "Best fit" : "Default")}</option>
              <option value="name">{t("Name")}</option>
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {list.map((l) => (
              <Card
                key={l.id}
                l={l}
                onOpen={() => onOpen(l.id)}
                match={!!cat && l.areas.includes(cat)}
                featured={(featured[l.id] ?? 0) > now}
                multiMode={multiMode}
                selected={eligible.includes(l.id)}
                contacted={contactedIds.includes(l.id)}
                onToggleSelect={() => toggleSelect(l.id)}
              />
            ))}
            {list.length === 0 && <p className="col-span-full py-10 text-center text-sm text-muted">{t("No lawyers match your search.")}</p>}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-line p-4">
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{t("Are you a lawyer?")}</p><p className="text-xs text-muted">{t("Receive clients whose case is already organised. Set your own fee. Apply in 5 minutes.")}</p></div>
            <button onClick={() => setJoin(true)} className="rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:border-accent">{t("Join as a lawyer")}</button>
          </div>
          {join && <LawyerJoin onClose={() => setJoin(false)} />}
        </div>
      </div>

      {multiMode && (
        <div className="shrink-0 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <p className="text-sm font-medium">{t("{n} of 3 selected", { n: eligible.length })}</p>
            <button
              disabled={!eligible.length}
              onClick={() => onApplyMultiple(eligible)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-fg disabled:opacity-40"
            >
              <Send size={15} />{t("Review summary")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
