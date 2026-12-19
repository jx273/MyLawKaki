"use client";

import type { CaseFile } from "@/lib/case";
import { KIND_LABEL } from "@/lib/case";
import { useState } from "react";
import { Eye, Lock } from "lucide-react";
import { decryptToBlob } from "@/lib/vault";
import { useI18n } from "@/lib/i18n";
import { StarMap } from "./StarMap";
import { AssessmentCard } from "./AssessmentCard";

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-3 py-1.5 text-sm">
      <dt className="w-24 shrink-0 text-muted">{k}</dt>
      <dd className="min-w-0 flex-1">{v}</dd>
    </div>
  );
}
function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card rounded-2xl p-5">
      <h3 className="eyebrow">{title}</h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function DocRow({ d }: { d: CaseFile["docs"][number] }) {
  const { t } = useI18n();
  const [err, setErr] = useState("");
  const open = async () => {
    setErr("");
    try {
      const url = URL.createObjectURL(await decryptToBlob(d.enc!.fileId));
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      setErr(e instanceof Error ? e.message : t("The file could not be opened."));
    }
  };
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="min-w-0">{t(d.name)} · {t(KIND_LABEL[d.kind])} · {t(d.date)}</span>
      {d.enc && (
        <>
          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent"><Lock size={11} />{t("Encrypted")}</span>
          <button onClick={open} className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs font-medium text-fg hover:border-accent"><Eye size={12} />{t("Open")}</button>
        </>
      )}
      {err && <span role="alert" className="w-full text-xs text-bad">{err}</span>}
    </li>
  );
}

/** Same layout for the client and for the lawyer. */
export function CaseView({ c }: { c: CaseFile }) {
  const { t, locale } = useI18n();
  const b = c.brief;
  const nc = b.basedOn.chats.length, nd = b.basedOn.documents;
  const date = new Date(c.createdAt).toLocaleDateString(locale);
  const prepared = nc === 1 ? (nd === 1 ? "Prepared {date} from 1 AI chat and 1 document. Not legal advice." : "Prepared {date} from 1 AI chat and {docs} documents. Not legal advice.") : nd === 1 ? "Prepared {date} from {chats} AI chats and 1 document. Not legal advice." : "Prepared {date} from {chats} AI chats and {docs} documents. Not legal advice.";
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-accent p-5 text-accent-fg shadow-[var(--shadow)]">
        <p className="eyebrow !text-accent-fg opacity-70">{t("Case brief")}</p>
        <h2 className="mt-1 font-display text-xl font-semibold leading-snug">{t(b.issue.title)}</h2>
        <p className="mt-2 text-xs opacity-75">
          {t(prepared, { date, chats: nc, docs: nd })}
        </p>
      </div>
      {c.id?.endsWith("-demo") && <AssessmentCard c={c} audience="client" />}
      <Block title={t("Client")}><dl><Row k={t("Name")} v={b.client.name} /><Row k={t("Email")} v={b.client.email} /><Row k={t("Phone")} v={t(b.client.phone)} /><Row k={t("Location")} v={t(b.client.location)} /></dl></Block>
      <Block title={t("Employer and job")}><dl><Row k={t("Employer")} v={b.employer.name} /><Row k={t("Address")} v={t(b.employer.address)} /><Row k={t("Position")} v={t(b.employment.position)} /><Row k={t("Started")} v={t(b.employment.startDate)} /><Row k={t("Salary")} v={t(b.employment.salary)} /><Row k={t("Contract")} v={t(b.employment.contract)} /></dl></Block>
      <Block title={t("The issue")}><p className="text-sm"><span className="font-semibold">{t(b.issue.category)}.</span> {t(b.issue.summary)}</p><dl className="mt-2"><Row k={t("Amount")} v={t(b.amount)} /><Row k={t("Client wants")} v={t(b.wants)} /></dl></Block>
      <Block title={t("Timeline")}>
        <ol className="space-y-2 border-l-2 border-line pl-4 text-sm">
          {b.timeline.map((ev) => <li key={ev.date + ev.event} className="relative"><span className="absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full bg-gold" /><span className="font-semibold">{t(ev.date)}</span><br />{t(ev.event)}</li>)}
        </ol>
      </Block>
      <Block title={t("Still unclear")}><ul className="list-disc space-y-1 pl-5 text-sm">{b.openQuestions.map((q) => <li key={q}>{t(q)}</li>)}</ul></Block>
      <Block title={t("Documents and how they connect")}>
        <StarMap docs={c.docs} links={c.links} title={b.issue.category} />
        <ul className="mt-3 space-y-1.5 text-sm text-muted">{c.docs.map((d) => <DocRow key={d.id} d={d} />)}</ul>
      </Block>
      {b.basedOn.chats.length > 0 && <p className="px-1 text-xs text-muted">{t("Based on: {chats}", { chats: b.basedOn.chats.map((x) => t(x)).join("; ") })}</p>}
    </div>
  );
}
