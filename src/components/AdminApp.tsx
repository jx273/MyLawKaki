"use client";

import { useState } from "react";
import { BadgeCheck, Bell, FileText, Landmark, Search, UserRound, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { withTransition } from "@/lib/transition";
import { pushNotif } from "@/lib/notify";
import { AdminPayments } from "./AdminPayments";
import { useDirectory, type LawyerRec } from "@/lib/directory";
import { useAccounts } from "@/lib/accounts";
import { useUpdateStore } from "@/lib/content";
import { TOPICS, type LawUpdate } from "@/lib/updates";
import { BottomNav, type NavItem } from "./BottomNav";
import { Avatar, PageHeader } from "./LawyersTab";
import { RoleAccount } from "./RoleAccount";
import { BTN, BTN2, Chip, FIELD, Pill } from "./Chips";

const ITEMS: NavItem[] = [
  { id: "lawyers", label: "Lawyers", icon: BadgeCheck },
  { id: "updates", label: "Updates", icon: Bell },
  { id: "payments", label: "Payments", icon: Landmark },
  { id: "users", label: "Users", icon: Users },
  { id: "account", label: "Account", icon: UserRound },
];

const TOPIC_LIST = TOPICS.filter((t) => t !== "All");

/* ---------- Verify lawyers ---------- */
function VerifyLawyers() {
  const { t } = useI18n();
  const { all, upsert } = useDirectory();
  const [filter, setFilter] = useState<"pending" | "verified" | "rejected">("pending");
  const [openId, setOpenId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [now] = useState(() => Date.now());
  const [q, setQ] = useState("");
  const list = all.filter((l) => l.status === filter && (!q || `${l.name} ${l.firm}`.toLowerCase().includes(q.toLowerCase())));
  const open = all.find((l) => l.id === openId);
  const decide = (l: LawyerRec, status: "verified" | "rejected") => {
    upsert({ ...l, status, reason: status === "rejected" ? reason.trim() || "Certificate could not be verified." : undefined, reviewedAt: Date.now() });
    pushNotif({ id: `lawyer-${l.id}-${status}-${Date.now()}`, to: l.email, kind: "status", title: status === "verified" ? "You are approved" : "Your registration needs changes", body: status === "verified" ? "Your profile is now in the lawyer list. Clients can send you requests." : reason.trim() || "Certificate could not be verified. Upload a new certificate in Profile." });
    setOpenId(null); setReason("");
  };
  if (open) {
    return (
      <div className="flex h-full flex-col">
        <PageHeader title="Check lawyer" onBack={() => { setOpenId(null); setReason(""); }} />
        <div className="flex-1 overflow-y-auto px-4 pb-6">
          <div className="mx-auto max-w-2xl space-y-3">
            <div className="flex items-center gap-4"><Avatar name={open.name} size={64} /><div><p className="text-lg font-semibold">{open.name}</p><p className="text-sm text-muted">{open.firm} · {open.location}</p><p className="text-xs text-muted">{open.email}</p></div></div>
            <dl className="card grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl p-4 text-sm">{[[t("Bar body"), open.barBody ?? "-"], [t("Membership number"), open.barNo ?? "-"], [t("Admitted"), open.admitted ? String(open.admitted) : "-"], [t("Agreement accepted"), open.agreedAt ? new Date(open.agreedAt).toLocaleDateString() : "-"]].map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
            <div className="rounded-2xl border border-dashed border-line bg-surface p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold"><FileText size={16} />{t("Practising certificate")}</p>
              <p className="mt-1 text-xs text-muted">{open.certificate}</p>
              <p className="mt-2 text-xs text-muted">{t("Prototype: the file itself is not stored. A real system would show the uploaded certificate here for checking.")}</p>
            </div>
            {open.status === "rejected" && open.reason && <p className="text-sm text-bad">{t("Rejected: {reason}", { reason: open.reason })}</p>}
            <input className={FIELD} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("Reason for rejection or removal")} aria-label={t("Reason for rejection or removal")} />
            <div className="flex gap-2">
              {open.status !== "verified" && <button onClick={() => decide(open, "verified")} className={`${BTN} flex-1`}>{t("Approve")}</button>}
              <button onClick={() => decide(open, "rejected")} disabled={!reason.trim()} className={`${BTN2} flex-1 disabled:opacity-40`}>{t(open.status === "verified" ? "Remove verification" : "Reject")}</button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  const n = (s: string) => all.filter((l) => l.status === s).length;
  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Verify lawyers" />
      <div className="px-4 pb-3"><div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
        {(["pending", "verified", "rejected"] as const).map((s) => <Chip key={s} on={filter === s} onClick={() => setFilter(s)}>{t("{status} ({n})", { status: t(s[0].toUpperCase() + s.slice(1)), n: n(s) })}</Chip>)}
        <label className="card ml-auto flex min-w-40 items-center gap-2 rounded-full px-3.5 py-2 focus-within:border-accent"><Search size={14} className="text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search name or firm")} aria-label={t("Search lawyers")} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" /></label>
      </div></div>
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <ul className="stagger mx-auto max-w-3xl space-y-2">
          {list.map((l) => (
            <li key={l.id}><button onClick={() => setOpenId(l.id)} className="lift card flex w-full items-center gap-3 rounded-2xl p-4 text-left hover:border-accent">
              <Avatar name={l.name} size={44} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{l.name}</span><span className="block truncate text-xs text-muted">{l.firm} · {l.location} · {l.areas.join(", ")}</span><span className="block truncate text-xs text-muted">{l.certificate}{l.submittedAt ? ` · ${t("submitted {n} day(s) ago", { n: Math.max(1, Math.round((now - l.submittedAt) / 864e5)) })}` : ""}</span></span>
              {l.status === "pending" ? <Pill tone="wait">{t("Needs review")}</Pill> : l.status === "rejected" ? <Pill tone="bad">{t("Rejected")}</Pill> : <Pill tone="ok">{t("Verified")}</Pill>}
            </button></li>
          ))}
          {list.length === 0 && <li className="py-12 text-center text-sm text-muted">{t("Nothing here.")}</li>}
        </ul>
      </div>
    </div>
  );
}

function Updates() {
  const { t, locale } = useI18n();
  const { published, setPublished, drafts, setDrafts } = useUpdateStore();
  const [edit, setEdit] = useState<LawUpdate | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const open = (draft: LawUpdate) => { setMessage(""); setError(""); setEdit(draft); };
  const newUpdate = () => open({ id: crypto.randomUUID(), topic: "Wages", date: "", title: "", summary: "", why: "", url: "" });
  const discard = (id: string) => {
    setDrafts((items) => items.filter((item) => item.id !== id));
    setEdit(null);
    setMessage(t("Draft rejected. It will not be published."));
  };
  const publish = (update: LawUpdate) => {
    const title = update.title.trim();
    const summary = update.summary.trim();
    const url = URL.canParse(update.url) ? new URL(update.url) : null;
    if (!title || !summary || url?.protocol !== "https:") {
      setError(t("Enter a title, summary and an HTTPS source link."));
      return;
    }
    const date = new Date().toLocaleDateString(locale, { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short", year: "numeric" });
    setPublished((items) => [{ ...update, title, summary, why: update.why.trim(), url: url.href, date: `${date} (sample)` }, ...items.filter((item) => item.id !== update.id)]);
    setDrafts((items) => items.filter((item) => item.id !== update.id));
    setEdit(null);
    setMessage(t("Update published."));
  };
  const set = (patch: Partial<LawUpdate>) => setEdit((value) => value ? { ...value, ...patch } : value);

  return (
    <div className="flex h-full flex-col">
      <PageHeader title={edit ? "Review draft" : "Law updates"} onBack={edit ? () => setEdit(null) : undefined} />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <div className="mx-auto max-w-2xl space-y-3">
          {edit ? (
            <form className="card space-y-3 rounded-2xl p-4" onSubmit={(event) => { event.preventDefault(); publish(edit); }}>
              <label className="block text-sm">{t("Title")}<input className={FIELD} required value={edit.title} onChange={(event) => set({ title: event.target.value })} /></label>
              <div className="flex flex-wrap gap-2">{TOPIC_LIST.map((topic) => <Chip key={topic} on={edit.topic === topic} onClick={() => set({ topic })}>{t(topic)}</Chip>)}</div>
              <label className="block text-sm">{t("Summary")}<textarea className={FIELD} required rows={3} value={edit.summary} onChange={(event) => set({ summary: event.target.value })} /></label>
              <label className="block text-sm">{t("Why it matters")}<textarea className={FIELD} rows={2} value={edit.why} onChange={(event) => set({ why: event.target.value })} /></label>
              <label className="block text-sm">{t("Official source link")}<input className={FIELD} type="url" required value={edit.url} onChange={(event) => set({ url: event.target.value })} /></label>
              {error && <p role="alert" className="text-sm text-bad">{error}</p>}
              <div className="flex gap-2">
                <button className={`${BTN} flex-1`}>{t("Publish")}</button>
                {drafts.some((item) => item.id === edit.id) && <button type="button" onClick={() => discard(edit.id)} className={BTN2}>{t("Reject")}</button>}
              </div>
            </form>
          ) : (
            <>
              <button onClick={newUpdate} className={`${BTN} w-full`}>{t("New law update")}</button>
              {message && <p role="status" className="rounded-2xl bg-accent-soft p-3 text-sm text-accent">{message}</p>}
              {drafts.length > 0 && <section className="space-y-2">
                <h2 className="pt-2 font-semibold">{t("Drafts ({n})", { n: drafts.length })}</h2>
                {drafts.map((item) => <button key={item.id} onClick={() => open(item)} className="card block w-full rounded-2xl p-4 text-left text-sm hover:border-accent">{t(item.title)}</button>)}
              </section>}
              <section className="space-y-2">
                <h2 className="pt-2 font-semibold">{t("Published ({n})", { n: published.length })}</h2>
                {published.map((item) => (
                  <div key={item.id} className="card flex items-start gap-3 rounded-2xl p-4 text-sm">
                    <div className="min-w-0 flex-1"><p className="font-medium">{t(item.title)}</p><p className="text-xs text-muted">{item.date} · {t(item.topic)}</p></div>
                    <button onClick={() => setPublished((items) => items.filter((current) => current.id !== item.id))} className="text-xs font-semibold text-bad">{t("Withdraw")}</button>
                  </div>
                ))}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Accounts() {
  const { t } = useI18n();
  const { all, upsert } = useAccounts();
  const [query, setQuery] = useState("");
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);
  const results = all.filter((account) => (account.role === "user" || (account.role === "lawyer" && account.status === "suspended")) &&
    `${account.name} ${account.email}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Users" />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <div className="mx-auto max-w-3xl space-y-3">
          <input className={FIELD} value={query} onChange={(event) => { setQuery(event.target.value); setConfirmEmail(null); }} placeholder={t("Search name or email")} aria-label={t("Search accounts")} />
          {results.length === 0 && <p className="py-8 text-center text-sm text-muted">{t("Nothing here.")}</p>}
          <ul className="space-y-2">
            {results.map((account) => {
              const suspended = account.status === "suspended";
              return <li key={account.email} className="card flex flex-wrap items-center gap-3 rounded-2xl p-4 text-sm">
                <div className="min-w-32 flex-1">
                  <p className="font-semibold">{account.name}</p>
                  <p className="break-all text-xs text-muted">{account.email}</p>
                </div>
                <Pill tone={suspended ? "bad" : "ok"}>{t(suspended ? "Suspended" : "Active")}</Pill>
                {confirmEmail === account.email ? (
                  <div className="flex items-center gap-2">
                    <button onClick={() => {
                      upsert({ ...account, status: suspended ? "active" : "suspended" });
                      setConfirmEmail(null);
                    }} className={BTN}>{t("Confirm")}</button>
                    <button onClick={() => setConfirmEmail(null)} className={BTN2}>{t("Cancel")}</button>
                  </div>
                ) : <button onClick={() => setConfirmEmail(account.email)} className={BTN2}>{t(suspended ? "Reactivate" : "Suspend")}</button>}
              </li>;
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function AdminApp() {
  const { user, signOut } = useAuth();
  const [tab, setTabRaw] = useState("lawyers");
  const setTab = (id: string) => withTransition(() => setTabRaw(id));
  const who = user ? { name: user.name, role: user.role ?? "" } : undefined;
  const nav = <BottomNav tab={tab} onChange={setTab} items={ITEMS} who={who} onSignOut={signOut} />;

  return (
    <div className="flex h-dvh bg-sky text-fg">
      <div className="hidden lg:flex">{nav}</div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1">
          {tab === "lawyers" && <VerifyLawyers />}
          {tab === "updates" && <Updates />}
          {tab === "payments" && <AdminPayments />}
          {tab === "users" && <Accounts />}
          {tab === "account" && <RoleAccount note="Administrator actions are saved in this browser." />}
        </div>
        <div className="lg:hidden">{nav}</div>
      </div>
    </div>
  );
}
