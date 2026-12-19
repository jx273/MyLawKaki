"use client";

import { appointmentLabel, availableTimes } from "@/lib/appointments";
import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Clock, Languages, MapPin, ShieldCheck, Star, Video } from "lucide-react";
import { useDirectory } from "@/lib/directory";
import { DEFAULT_REVIEWS, type Review } from "@/lib/lawyerData";
import { useStored, type Consult } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import { TrustBar } from "./TrustBar";
import { Avatar, PageHeader } from "./LawyersTab";

export function LawyerDetail({
  id,
  onBack,
  onConsult,
}: {
  id: string;
  onBack: () => void;
  onConsult: (mode?: "summary_first" | "direct") => void;
}) {
  const { t, locale } = useI18n();
  const { find, all } = useDirectory();
  const l = find(id) ?? all[0];
  const [consults] = useStored<Consult[]>("mlk-consults", []);
  const [storedReviews] = useStored<Review[]>("mlk-reviews", []);
  const [now, setNow] = useState(0);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setNow(Date.now()), []);
  const recent = consults.filter((c) => c.lawyerId === l.id && (c.payment?.status === "paid" || c.paidWith === "credit") && now - c.paidAt < 30 * 864e5).length;

  const reviews = useMemo(() => {
    const mine = storedReviews.filter((r) => r.lawyerId === l.id);
    if (mine.length > 0) return [...mine].sort((a, b) => b.at - a.at);
    return l.submittedAt === 0 ? DEFAULT_REVIEWS.slice(0, 3).map((r) => ({ ...r, lawyerId: l.id })) : [];
  }, [storedReviews, l.id, l.submittedAt]);

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.stars, 0) / reviews.length).toFixed(1)
    : String(l.rating);
  const reviewCount = Math.max(l.reviews, reviews.length);

  return (
    <div className="flex h-full flex-col">
      <PageHeader title={t("Lawyer profile")} onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center gap-4">
            <Avatar name={l.name} size={72} />
            <div>
              <p className="flex items-center gap-1.5 font-display text-2xl font-semibold">{l.name}<BadgeCheck size={18} className="text-accent" /></p>
              <p className="text-sm text-muted">{l.firm}</p>
              {l.submittedAt === 0 && <span className="mt-1 inline-block rounded-full bg-user px-2.5 py-0.5 text-[11px] text-muted">{t("Sample profile")}</span>}
            </div>
          </div>
          {recent > 0 && <p className="mt-3 text-sm text-muted">{t(recent > 1 ? "[{n}] consultations booked with {name} in the last 30 days." : "[{n}] consultation booked with {name} in the last 30 days.", { n: recent, name: l.name.split(" ")[0] }).split(/\[|\]/).map((p, i) => (i % 2 ? <b key={i} className="text-fg">{p}</b> : p))}</p>}
          <div className="mt-4"><TrustBar /></div>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[
              [avgRating, t("{n} reviews", { n: reviewCount }), <Star key="s" size={14} className="fill-current text-gold" />],
              [t("{n} yrs", { n: l.years }), t("experience"), <Clock key="c" size={14} />],
              [`RM ${l.fee}`, t("30 minutes"), null],
            ].map(([a, b, icon], i) => (
              <div key={i} className="card rounded-2xl py-3">
                <p className="flex items-center justify-center gap-1 font-display text-lg font-semibold">{icon}{a as string}</p>
                <p className="text-xs text-muted">{b as string}</p>
              </div>
            ))}
          </div>
          <h2 className="eyebrow mt-7">{t("About")}</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{t(l.bio)}</p>
          <h2 className="eyebrow mt-6">{t("Practice areas")}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">{l.areas.map((a) => <span key={a} className="rounded-full bg-accent-soft px-3 py-1 text-sm text-accent">{t(a)}</span>)}</div>
          <ul className="mt-5 space-y-2 text-sm">
            <li className="flex items-center gap-2"><MapPin size={16} className="text-muted" />{l.location}</li>
            <li className="flex items-center gap-2"><Languages size={16} className="text-muted" />{l.languages.map((x) => t(x)).join(", ")}</li>
            <li className="flex items-center gap-2"><Video size={16} className="text-muted" />{l.videoComfortable === false ? t("Prefers text chat or in-person discussion") : t("30-min video call supported")}</li>
            <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-muted" />{t("Demo video room. Recording is disabled.")}</li>
          </ul>
          <h2 className="eyebrow mt-6">{t("Available times")}</h2>
          <div className="mt-2 flex flex-wrap gap-2">{(now ? availableTimes(l.slots, now) : []).map((at) => <span key={at} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm">{appointmentLabel(at, locale)}</span>)}</div>

          <h2 className="eyebrow mt-7">{t("Client feedback")}</h2>
          <ul className="mt-2.5 space-y-2.5">
            {reviews.map((r) => (
              <li key={r.id} className="card rounded-2xl p-4">
                <div className="flex items-center gap-2">
                  <Avatar name={r.client} size={28} />
                  <span className="text-sm font-semibold">{r.client}</span>
                  <span className="ml-auto text-xs text-muted">{t(r.topic)} · {new Date(r.at).toLocaleDateString(locale, { day: "numeric", month: "short" })}</span>
                </div>
                <p className="mt-1.5 flex gap-0.5 text-gold" aria-label={t("{n} out of 5", { n: r.stars })}>
                  {Array.from({ length: 5 }, (_, i) => <Star key={i} size={14} fill={i < r.stars ? "currentColor" : "none"} />)}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed">{t(r.text)}</p>
                {r.reply && (
                  <p className="mt-2 rounded-xl bg-user px-3 py-2 text-xs">
                    <span className="block font-semibold text-accent">{l.name}</span>
                    {t(r.reply)}
                  </p>
                )}
              </li>
            ))}
            {reviews.length === 0 && (
              <li className="card rounded-2xl p-4 text-sm text-muted">{t("No client feedback yet.")}</li>
            )}
          </ul>
        </div>
      </div>
      <div className="shrink-0 border-t border-line bg-surface p-3">
        <div className="mx-auto flex max-w-2xl gap-2">
          <button onClick={() => onConsult("summary_first")} className="flex-1 rounded-xl bg-accent py-3.5 text-sm font-semibold text-accent-fg">
            {t("Send screening summary")}
          </button>
        </div>
      </div>
    </div>
  );
}
