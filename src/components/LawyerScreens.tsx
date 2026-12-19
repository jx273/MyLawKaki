"use client";

import { useState } from "react";
import { appointmentLabel, roomStartsAt, isConfirmed } from "@/lib/appointments";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useDirectory } from "@/lib/directory";
import { useMine } from "@/lib/lawyerData";
import { BTN, Chip, FIELD } from "./Chips";
import { PageHeader } from "./LawyersTab";

export function Calendar({ onOpen }: { onOpen: (id: string) => void }) {
  const { t, locale } = useI18n();
  const { mine } = useMine();
  const { user } = useAuth();
  const { find, upsert } = useDirectory();
  const rec = user?.lawyerId ? find(user.lawyerId) : undefined;
  const [newSlot, setNewSlot] = useState("");
  const [slotError, setSlotError] = useState("");
  const dated = rec?.slots.filter((label) => label.endsWith("+08:00")) ?? [];
  const addSlot = (now: number) => {
    if (!rec || !newSlot) return;
    const label = `${newSlot}+08:00`;
    if (!(Date.parse(label) > now)) {
      setSlotError("Choose a future date and time.");
      return;
    }
    upsert({ ...rec, slots: [...new Set([...rec.slots, label])] });
    setNewSlot("");
    setSlotError("");
  };
  const sessions = mine.filter((c) => c.at && isConfirmed(c)).sort((a, b) => roomStartsAt(a)! - roomStartsAt(b)!);
  const ALL = ["Today 7:30 PM", "Tomorrow 10:00 AM", "Tomorrow 3:00 PM", "Thu 11:30 AM", "Fri 9:00 AM", "Fri 2:00 PM", "Sat 10:00 AM"];
  const toggle = (s: string) => rec && upsert({ ...rec, slots: rec.slots.includes(s) ? rec.slots.filter((x) => x !== s) : [...rec.slots, s] });
  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Calendar" />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <div className="mx-auto grid max-w-4xl gap-4 lg:grid-cols-[1.4fr_1fr]">
          <section className="card rounded-3xl p-5">
            <h2 className="font-display text-lg font-semibold">{t("Agenda")}</h2>
            {sessions.length === 0 && <p className="mt-3 text-sm text-muted">{t("No sessions booked.")}</p>}
            <ul className="mt-3 space-y-2">
              {sessions.map((consult) => (
                <li key={consult.id}>
                  <button onClick={() => onOpen(consult.id)} className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-line p-3 text-left text-sm hover:border-accent">
                    <span className="font-medium">{consult.anonymous ? t("Anonymous Client") : consult.client?.name ?? t("Client")}</span>
                    <span className="text-muted">{appointmentLabel(roomStartsAt(consult)!, locale)} · MYT</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="card h-fit rounded-3xl p-5">
            <h2 className="font-display text-lg font-semibold">{t("My availability")}</h2>
            <p className="mt-1 text-xs text-muted">{t("Clients can only book the slots you switch on.")}</p>
            <div className="mt-3 flex flex-wrap gap-2">{ALL.map((s) => <Chip key={s} on={!!rec?.slots.includes(s)} onClick={() => toggle(s)}>{t(s)}</Chip>)}</div>
            <form className="mt-4 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); addSlot(performance.timeOrigin + event.timeStamp); }}>
              <label className="text-sm font-medium">{t("Add dated availability (MYT)")}
                <input className={`${FIELD} mt-1`} type="datetime-local" value={newSlot} onChange={(event) => setNewSlot(event.target.value)} />
              </label>
              <button className={`${BTN} self-end`} disabled={!newSlot}>{t("Add time")}</button>
            </form>
            {slotError && <p role="alert" className="mt-2 text-xs text-bad">{t(slotError)}</p>}
            {dated.length > 0 && <ul className="mt-3 space-y-2">
              {[...dated].sort().map((label) => <li key={label} className="flex items-center justify-between gap-2 text-sm">
                <span>{appointmentLabel(Date.parse(label), locale)}</span>
                <button aria-label={`${t("Remove")} ${appointmentLabel(Date.parse(label), locale)}`} onClick={() => toggle(label)} className="text-xs font-semibold text-bad">{t("Remove")}</button>
              </li>)}
            </ul>}
          </section>
        </div>
      </div>
    </div>
  );
}
