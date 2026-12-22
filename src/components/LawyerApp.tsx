"use client";

import { rm } from "@/lib/payments";
import { bothJoined, inWindow, appointmentLabel, availableTimes, canBookScreening, hasDiscussed, isFreeChat, isConfirmed, isFunded, roomStartsAt, SESSION_MS, slotIsFree, withBookingLock } from "@/lib/appointments";
import { accountKey } from "@/lib/account-store";
import { OriginalViewer } from "./OriginalViewer";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Briefcase, CalendarDays, EyeOff, Inbox, MapPin, Search, Shield, Sparkles, UserCog, UserRound, Video } from "lucide-react";
import { Calendar } from "./LawyerScreens";
import { useAuth } from "@/lib/auth";
import { AREAS } from "@/lib/lawyers";
import { maskCaseFile } from "@/lib/case";
import { currentLawyer, useDirectory } from "@/lib/directory";
import { readStored, useStored, type Consult, type LawyerMsg } from "@/lib/store";
import type { PlanState } from "@/lib/plan";
import { GatewaySheet } from "./GatewaySheet";
import { BottomNav, type NavItem } from "./BottomNav";
import { pushNotif } from "@/lib/notify";
import { Avatar, PageHeader } from "./LawyersTab";
import { settlementTotals } from "@/lib/payments";
import { RoleAccount } from "./RoleAccount";
import { withTransition } from "@/lib/transition";
import { statusOf, useMine } from "@/lib/lawyerData";
import { BTN, BTN2, Chip, FIELD, Pill, Segmented } from "./Chips";
import { useI18n } from "@/lib/i18n";

const ITEMS: NavItem[] = [
  { id: "consultations", label: "Consultations", icon: Briefcase },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "profile", label: "Profile", icon: UserCog },
  { id: "account", label: "Account", icon: UserRound },
];

function clientDisplay(c: Consult, t: (s: string) => string) {
  return c.anonymous ? t("Anonymous Client") : (c.client?.name ?? t("Client"));
}

function StatusPill({ c }: { c: Consult }) {
  const { t } = useI18n();
  const s = statusOf(c);
  if (s === "withdrawn") return <Pill tone="plain">{t("Withdrawn")}</Pill>;
  if (s === "accepted" && c.applicationMode === "summary_first" && !c.approached) {
    return <Pill tone="ok">{t(canBookScreening(c) ? "Video offered" : "Available to chat")}</Pill>;
  }
  return s === "pending" ? <Pill tone="wait">{t("New request")}</Pill> : s === "accepted" ? <Pill tone="ok">{t("In progress")}</Pill> : s === "done" ? <Pill tone="plain">{t("Completed")}</Pill> : <Pill tone="bad">{t("Declined")}</Pill>;
}

type Filter = "all" | "pending" | "accepted" | "done";

function Consultations({ onOpen }: { onOpen: (id: string) => void }) {
  const { t, locale } = useI18n();
  const { mine } = useMine();
  const { user } = useAuth();
  const { find } = useDirectory();
  const rec = user?.lawyerId ? find(user.lawyerId) : undefined;
  const [f, setF] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const count = (s: Filter) => (s === "all" ? mine.length : mine.filter((c) => statusOf(c) === s).length);
  const query = q.trim().toLowerCase();
  const list = mine.filter((c) => (f === "all" || statusOf(c) === f) &&
    (!query || `${clientDisplay(c, t)} ${c.caseTitle ?? c.topic ?? ""}`.toLowerCase().includes(query)))
    .sort((a, b) => b.paidAt - a.paidAt);
  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Consultations" />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {rec && rec.status !== "verified" && (
            <p className="rounded-2xl border border-gold/40 bg-gold-soft p-4 text-sm text-fg">
              {rec.status === "pending" ? t("Your practising certificate is waiting for verification. You will appear in the lawyer list after an administrator approves it.") : rec.reason ? t("Your registration was rejected: {reason} Upload a new certificate in Profile.", { reason: rec.reason }) : t("Your registration was rejected. Upload a new certificate in Profile.")}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Segmented<Filter> label="Filter requests" value={f} onChange={setF} options={[{ id: "all", label: t("All {n}", { n: count("all") }) }, { id: "pending", label: t("New {n}", { n: count("pending") }) }, { id: "accepted", label: t("Active {n}", { n: count("accepted") }) }, { id: "done", label: t("Done {n}", { n: count("done") }) }]} />
            <label className="card flex min-w-40 flex-1 items-center gap-2 rounded-full px-3.5 py-2 focus-within:border-accent"><Search size={15} className="text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search cases or clients")} aria-label={t("Search cases or clients")} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" /></label>
          </div>
          {mine.length === 0 && (
            <div className="card mx-auto mt-8 max-w-sm rounded-2xl p-6 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent"><Inbox size={20} /></span>
              <p className="mt-3 font-display text-lg font-semibold">{t("No requests yet")}</p>
              <p className="mt-1 text-sm text-muted">{t("New client enquiries will appear here.")}</p>
            </div>
          )}
          <ul className="stagger space-y-2.5">
            {list.map((c) => {
              const cname = clientDisplay(c, t);
              return (
                <li key={c.id}>
                  <button onClick={() => onOpen(c.id)} className="lift card flex w-full items-center gap-3 rounded-2xl p-4 text-left hover:border-accent">
                    <Avatar name={cname} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-semibold">{cname}</span>
                        {c.anonymous && <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-semibold text-gold"><Shield size={10} />{t("Anonymous")}</span>}
                        {c.applicationMode === "summary_first" && <span className="rounded-full bg-user px-2 py-0.5 text-[10px] font-medium text-muted">{t("Summary review")}</span>}
                      </span>
                      <span className="block truncate text-xs text-muted">{t(c.caseTitle ?? c.topic ?? "Case")}</span>
                      {isConfirmed(c) && c.at !== undefined && <span className="block text-xs text-muted">{appointmentLabel(roomStartsAt(c)!, locale)} · MYT</span>}
                      {c.feedback && <span className="text-xs text-gold">{t("Private feedback")} · {c.feedback.stars}/5</span>}
                    </span>
                    <StatusPill c={c} />
                  </button>
                </li>
              );
            })}
            {mine.length > 0 && list.length === 0 && <li className="py-8 text-center text-sm text-muted">{t("No requests match.")}</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Desk({ id, onBack }: { id: string; onBack: () => void }) {
  const { t, locale } = useI18n();
  const { mine, setConsults } = useMine();
  const { find } = useDirectory();
  const c = mine.find((x) => x.id === id);
  const [, setPlan] = useStored<PlanState>(accountKey("mlk-plan", c?.client?.email), { plan: "free", credits: 0 });
  const [openedAt] = useState(() => Date.now());
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState("");
  const [text, setText] = useState("");
  const [pane, setPane] = useState<"chat" | "case">("chat");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [c?.messages.length]);
  if (!c) return null;
  const s = statusOf(c);
  const cname = clientDisplay(c, t);
  const confirmed = isConfirmed(c);
  const shared = confirmed || (c.status === "done" && isFunded(c));
  const inPerson = shared && c.meetingMode === "in_person";
  const documents = shared && c.caseFile ? maskCaseFile(c.caseFile, c.anonymous, c.hideWorkDetails).docs : [];
  const hasDocuments = documents.length > 0;
  const showDocuments = hasDocuments && pane === "case";
  const viewer = documents.find((doc) => doc.id === viewerId);
  const settlement = settlementTotals([c], openedAt);
  const updateProposal = async (accept: boolean) => {
    setScheduleError("");
    await withBookingLock(() => {
      const list = readStored<Consult[]>("mlk-consults", []);
      const latest = list.find((item) => item.id === c.id);
      const proposal = latest?.scheduleProposal;
      if (!latest || !proposal || !isConfirmed(latest)) return;
      const now = Date.now();
      if (accept && ((roomStartsAt(latest) ?? 0) <= now || !availableTimes(find(latest.lawyerId)?.slots ?? [], now).includes(proposal.at) ||
        !slotIsFree(list, latest.id, latest.lawyerId, proposal.at, now))) {
        setScheduleError("The proposed time is no longer available.");
        return;
      }
      setConsults(list.map((item) => item.id === latest.id ? {
        ...item,
        ...(accept ? { at: proposal.at, selectedDate: undefined, slot: appointmentLabel(proposal.at, locale), video: { ...item.video, delayMinutes: 0, proposedDelay: undefined } } : {}),
        scheduleProposal: undefined,
      } : item));
      if (latest.client?.email) pushNotif({
        id: `schedule-${latest.id}-${now}`, to: latest.client.email, kind: "status",
        title: accept ? "New video time confirmed" : "Time change declined",
        body: accept ? appointmentLabel(proposal.at, locale) : "Your original booking is still confirmed.",
      });
    });
  };
  const patch = (p: Partial<Consult>, message?: LawyerMsg) => {
    const list = readStored<Consult[]>("mlk-consults", []);
    const latest = list.find((item) => item.id === c.id && item.lawyerId === c.lawyerId);
    if (!latest || statusOf(latest) !== s || latest.at !== c.at || (p.status === "done" && !isConfirmed(latest))) return false;
    if (p.status === "accepted" && find(c.lawyerId)?.status !== "verified") {
      setScheduleError("A verified profile is required to accept this enquiry.");
      return false;
    }
    const to = latest.client?.email;
    if (to && p.status) {
      const n = {
        accepted: c.applicationMode === "summary_first"
          ? ["Your lawyer is available to talk", "Open My cases to send a free message."]
          : ["Your lawyer accepted the request", "You can now chat about your case."],
        declined: ["Your lawyer declined the request", c.paidWith === "pending" ? "You can contact another lawyer." : "Your fee or credit has been returned."],
        withdrawn: ["Screening request withdrawn", ""],
        done: ["Your consultation is completed", "You can leave feedback for your lawyer."],
        pending: ["", ""],
      }[p.status];
      pushNotif({ id: `status-${c.id}-${p.status}`, to, kind: "status", title: n[0], body: n[1] });
    }
    if (to && message && !p.status) pushNotif({ id: `lawyer-${c.id}-${message.id}`, to, kind: "lawyer", title: "New message from your lawyer", body: message.text.slice(0, 120) });
    setConsults(list.map((item) => item.id === latest.id
      ? { ...item, ...p, video: p.video ? { ...item.video, ...p.video } : item.video, messages: message ? [...item.messages, message] : item.messages }
      : item));
    return true;
  };
  const accept = () => patch({
    status: "accepted", lawyerActive: true, screeningQuestion: undefined,
    video: { flowAcceptedByLawyer: false, lawyerComfortable: find(c.lawyerId)?.videoComfortable !== false },
  });
  const decline = (at: number) => {
    const changed = patch({ status: "declined", lawyerActive: true, slotHold: undefined, ...(c.payment ? { payment: { ...c.payment, status: "refunded" as const, refundedAt: at } } : {}) });
    if (changed && c.paidWith === "credit") setPlan((p) => ({ ...p, credits: p.credits + 1 })); // credit goes back to the client (demo)
  };
  const send = (at: number) => {
    const v = text.trim();
    if (!v) return;
    if (s === "pending" && c.applicationMode === "summary_first") {
      const changed = patch({ screeningQuestion: v.slice(0, 400), lawyerActive: true });
      if (changed && c.client?.email) pushNotif({ id: `question-${c.id}-${at}`, to: c.client.email, kind: "lawyer", title: "The lawyer asked for more information", body: "Open My cases to respond." });
    } else if (s === "accepted") patch({ lawyerActive: true }, { id: crypto.randomUUID(), from: "lawyer", text: v, at });
    setText("");
  };

  const delayVideo = (minutes: number) => withBookingLock(() => {
    const list = readStored<Consult[]>("mlk-consults", []);
    const latest = list.find((item) => item.id === c.id);
    if (!latest || latest.at === undefined || !isConfirmed(latest) || latest.meetingMode !== "video") return;
    const now = Date.now();
    if (latest.video?.startedAt || latest.video?.lawyerJoinedAt || (roomStartsAt(latest) ?? 0) <= now || latest.at + minutes * 60_000 <= now) {
      setScheduleError("The room has already opened.");
      return;
    }
    if (!slotIsFree(list, latest.id, latest.lawyerId, latest.at, now, minutes)) {
      setScheduleError("The delay overlaps another reservation.");
      return;
    }
    setScheduleError("");
    setConsults(list.map((item) => item.id === latest.id ? { ...item, video: { ...item.video, proposedDelay: minutes === (latest.video?.delayMinutes ?? 0) ? undefined : minutes } } : item));
    if (latest.client?.email) pushNotif({ id: `delay-${latest.id}-${now}`, to: latest.client.email, kind: "status", title: "Video timing proposal", body: minutes ? `+${minutes} min` : "On time" });
  });

  const joinRoom = () => withBookingLock(() => {
    const now = Date.now();
    const list = readStored<Consult[]>("mlk-consults", []);
    const latest = list.find(item => item.id === c.id && item.lawyerId === c.lawyerId);
    if (!latest || latest.meetingMode !== "video" || !inWindow(latest, now)) {
      setScheduleError("Join during the agreed appointment window.");
      return;
    }
    setScheduleError("");
    if (!latest.video?.lawyerJoinedAt) setConsults(list.map(item => item.id !== c.id ? item : {
      ...item, video: { ...item.video, proposedDelay: undefined, lawyerJoinedAt: now }
    }));
  });
  const complete = () => withBookingLock(() => {
    const latest = readStored<Consult[]>("mlk-consults", []).find((item) => item.id === c.id);
    if (!latest || !isConfirmed(latest)) return;
    const now = Date.now();
    const start = roomStartsAt(latest);
    if (start !== undefined && now < start + SESSION_MS) {
      setScheduleError("Complete the consultation after the appointment window ends.");
      return;
    }
    if (latest.screeningVersion && latest.meetingMode === "video" && !latest.video?.startedAt) {
      setScheduleError("The demo room was not opened. The client can refund the booking.");
      return;
    }
    if (latest.screeningVersion && latest.meetingMode === "video" && !bothJoined(latest)) {
      setScheduleError("Both participants must join during the appointment.");
      return;
    }
    patch({ status: "done", completedAt: now, scheduleProposal: undefined });
  });

  const offered = canBookScreening(c);
  const allowVideo = find(c.lawyerId)?.videoComfortable !== false;
  const offerVideo = (offer: boolean) => withBookingLock(() => {
    const latest = readStored<Consult[]>("mlk-consults", []).find((item) => item.id === c.id);
    const profile = currentLawyer(c.lawyerId);
    if (!latest || !isFreeChat(latest) || !hasDiscussed(latest) || latest.lawyerId !== c.lawyerId) return;
    if (offer && (profile?.status !== "verified" || profile.videoComfortable === false)) return;
    if (!patch({ video: { flowAcceptedByLawyer: offer, lawyerComfortable: offer }, slotHold: undefined })) return;
    if (latest.client?.email) pushNotif({
      id: crypto.randomUUID(), to: latest.client.email, kind: "status",
      title: offer ? "Video offered" : "Free chat only",
      body: offer ? "Review the fee and choose a time in My cases. Text chat stays free." : "The lawyer is available by text only.",
    });
  });
  const delayMins = c.video?.delayMinutes ?? 0;

  return (
    <div className="relative flex h-full flex-col">
      <PageHeader title={cname} onBack={onBack} />
      {viewer && <OriginalViewer doc={viewer} onClose={() => setViewerId(null)} />}
      <div className="flex flex-wrap items-center gap-2 border-y border-line bg-accent-soft px-4 py-2 text-xs text-accent">
        <StatusPill c={c} />
        {shared && c.at !== undefined && <span>{appointmentLabel(roomStartsAt(c)!, locale)} · MYT</span>}
        <span className="inline-flex items-center gap-1">{inPerson ? <MapPin size={12} /> : shared && <Video size={12} />}{inPerson ? (c.locationNote || t("Location to discuss")) : shared && c.meetingMode === "video" ? t("30-min Video") : t("Text enquiry")}</span>
        {confirmed && <span>· RM {c.fee} {c.paidWith === "credit" ? t("(paid by plan credit)") : t("(paid)")}</span>}
        {c.anonymous && <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 font-semibold text-gold"><Shield size={11} />{t("Anonymous")}</span>}
        {c.hideWorkDetails && <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-muted"><EyeOff size={11} />{t("Work details hidden")}</span>}

      </div>

      {c.status === "accepted" && (
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-4 py-2 text-xs">
          {isFreeChat(c) && <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted">{t("Chat is free. A video consultation does not appoint the lawyer to represent you.")}</span>
            {!allowVideo ? <span>{t("Free chat only")}</span> : !hasDiscussed(c) ?
              <span className="font-medium">{t("Exchange a message each before offering video.")}</span> : <>
                <button className={BTN2} onClick={() => offerVideo(!offered)}>
                  {t(offered ? "Withdraw video offer" : "Offer paid video consultation")}
                </button>
                {!offered && c.video?.lawyerComfortable !== false && <button className={BTN2} onClick={() => offerVideo(false)}>{t("Free chat only")}</button>}
                {offered && <span>{t("Video offered")} · {rm(c.fee + c.serviceFee)}</span>}
              </>}
          </div>}
          {confirmed && c.meetingMode === "video" && !c.video?.lawyerJoinedAt && !c.video?.startedAt && <div className="flex flex-wrap items-center gap-2">
            <span>{t("Propose delay")}</span>
            {[0, 5, 10, 15].map((minutes) => <button key={minutes} aria-pressed={(c.video?.proposedDelay ?? delayMins) === minutes} onClick={() => delayVideo(minutes)} className={`rounded-full border px-2 py-1 ${delayMins === minutes ? "border-accent bg-accent-soft" : "border-line"}`}>{minutes ? `+${minutes}m` : t("On time")}</button>)}
            {c.video?.proposedDelay !== undefined && <span>{t("Awaiting client approval")}</span>}
          </div>}
          {confirmed && c.meetingMode === "video" && <>
            <button className={BTN2} onClick={joinRoom} disabled={!!c.video?.lawyerJoinedAt}>{t(c.video?.lawyerJoinedAt ? "Lawyer joined" : "Join demo room")}</button>
            {c.video?.startedAt && <span>{t("Client joined")}</span>}
          </>}
          {confirmed && c.scheduleProposal && <div className="flex flex-wrap gap-2">
            <span>{t("Client proposed")} · {appointmentLabel(c.scheduleProposal.at, locale)} · MYT</span>
            <button onClick={() => updateProposal(true)} className={BTN2}>{t("Confirm new time")}</button>
            <button onClick={() => updateProposal(false)} className={BTN2}>{t("Keep current time")}</button>
          </div>}
        </div>
      )}

      {scheduleError && <p role="alert" className="border-b border-line px-4 py-2 text-xs text-bad">{t(scheduleError)}</p>}

      {hasDocuments && (
        <div className="flex justify-center border-b border-line px-4 py-2 lg:hidden">
          <Segmented<"chat" | "case"> label="Consultation details" value={pane} onChange={setPane} options={[{ id: "chat", label: "Conversation" }, { id: "case", label: "Shared documents" }]} />
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <div className={`min-w-0 flex-1 flex-col ${showDocuments ? "hidden lg:flex" : "flex"}`}>
          {s === "pending" && (
            <div className="flex gap-2 px-4 pt-3">
              <button onClick={accept} className={`${BTN} flex-1`}>{c.applicationMode === "summary_first" ? t("Available to talk") : t("Accept")}</button>
              <button onClick={(event) => decline(performance.timeOrigin + event.timeStamp)} className={`${BTN2} flex-1`}>{t("Decline")}</button>
            </div>
          )}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <div className="mx-auto flex max-w-2xl flex-col gap-3">
              {c.feedback && c.status === "done" && <section className="card rounded-2xl p-4 text-sm">
                <h2 className="font-semibold">{t("Private feedback")} · {c.feedback.stars}/5</h2>
                {c.feedback.text && <p className="mt-2 whitespace-pre-wrap">{c.feedback.text}</p>}
              </section>}
              {c.status === "done" && (settlement.eligible > 0 || settlement.held > 0) && <p className="rounded-2xl bg-user px-4 py-3 text-sm text-muted">
                {t(settlement.eligible > 0 ? "Settlement eligible" : "Settlement pending")} · RM {(settlement.eligible || settlement.held).toFixed(2)}
              </p>}
              {c.note && <div className="pop self-start rounded-2xl bg-user px-4 py-2.5 text-sm"><p className="mb-1 text-xs text-muted">{t("Message from the client")}</p>{c.note}</div>}
              {c.messages.map((m) => (
                <div key={m.id} className={`pop flex ${m.from === "lawyer" ? "justify-end" : ""}`}>
                  <div className={`max-w-[80%] rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed ${m.from === "lawyer" ? "rounded-br-lg bg-accent text-accent-fg" : "rounded-bl-lg border border-line bg-surface"}`}>{m.text}</div>
                </div>
              ))}
              <div ref={end} />
            </div>
          </div>
          {confirmed && <div className="px-4"><button onClick={complete} className="mx-auto mb-2 block text-sm text-accent">{t("Mark consultation as completed")}</button></div>}
          {(s === "accepted" || s === "pending") && (
            <>
            <form onSubmit={(e) => { e.preventDefault(); send(performance.timeOrigin + e.timeStamp); }} className="mx-auto flex w-full max-w-2xl items-center gap-2 px-3 pb-3">
              <input value={text} onChange={(e) => setText(e.target.value)} disabled={s === "pending" && c.applicationMode !== "summary_first"} placeholder={s === "pending" ? t("Request clarification") : t("Reply to the client")} aria-label={t("Reply to the client")} className="flex-1 rounded-full border border-line bg-surface px-5 py-3 text-base outline-none focus:border-accent disabled:opacity-50" />
              <button disabled={!text.trim() || (s === "pending" && c.applicationMode !== "summary_first")} aria-label={t("Send")} className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-fg disabled:opacity-30"><ArrowUp size={20} /></button>
            </form>
            </>
          )}
        </div>
        {hasDocuments && (
          <aside className={`overflow-y-auto border-line bg-bg/60 px-4 py-4 lg:w-80 lg:flex-none lg:border-l ${showDocuments ? "block flex-1" : "hidden lg:block"}`}>
            <h2 className="mb-3 font-semibold">{t("Shared documents")}</h2>
            <ul className="space-y-2">
              {documents.map((doc) => <li key={doc.id}><button onClick={() => setViewerId(doc.id)} className={`${BTN2} block w-full break-words text-left`}>{doc.name}</button></li>)}
            </ul>
          </aside>
        )}
      </div>
    </div>
  );
}

function Profile() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const { find, upsert } = useDirectory();
  const rec = user?.lawyerId ? find(user.lawyerId) : undefined;
  const [f, setF] = useState<null | { name: string; firm: string; location: string; fee: string; years: string; languages: string; bio: string; areas: string[]; videoComfortable: boolean }>(null);
  const [cert, setCert] = useState("");
  const [boost, setBoost] = useState(false);
  const [featured, setFeatured] = useStored<Record<string, number>>("mlk-featured", {});
  const [now] = useState(() => Date.now());
  const [saved, setSaved] = useState("");
  const [err, setErr] = useState("");
  if (!rec) return <div className="p-6 text-sm text-muted">{t("Profile not found.")}</div>;
  const v = f ?? { name: rec.name, firm: rec.firm, location: rec.location, fee: String(rec.fee), years: String(rec.years), languages: rec.languages.join(", "), bio: rec.bio, areas: rec.areas, videoComfortable: rec.videoComfortable !== false };
  const set = (p: Partial<typeof v>) => { setSaved(""); setF({ ...v, ...p }); };
  const save = () => {
    const fee = Number(v.fee);
    if (v.name.trim().length < 2 || !v.firm.trim() || !(fee > 0) || v.areas.length === 0) return setErr(t("Please fill in your name, firm, a fee above 0, and at least one practice area."));
    setErr("");
    const newCert = cert && cert !== rec.certificate;
    upsert({ ...rec, name: v.name.trim(), firm: v.firm.trim(), location: v.location.trim(), fee, years: Number(v.years) || 0, languages: v.languages.split(",").map((x) => x.trim()).filter(Boolean), bio: v.bio.trim(), areas: v.areas, videoComfortable: v.videoComfortable, certificate: cert || rec.certificate, status: newCert ? "pending" : rec.status, reason: newCert ? undefined : rec.reason });
    setSaved(newCert ? t("Saved. Your new certificate is waiting for verification.") : t("Saved."));
    setCert("");
  };
  return (
    <div className="flex h-full flex-col">
      <PageHeader title="My profile" />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <div className="mx-auto max-w-2xl space-y-3">
          <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-4 text-sm">
            {t("Status:")} {rec.status === "verified" ? <Pill tone="ok">{t("Verified")}</Pill> : rec.status === "pending" ? <Pill tone="wait">{t("Waiting for verification")}</Pill> : <Pill tone="bad">{t("Rejected")}</Pill>}
            <span className="min-w-0 flex-1 truncate text-right text-xs text-muted">{rec.certificate}</span>
          </div>
          <input className={FIELD} value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder={t("Full name")} aria-label={t("Full name")} />
          <input className={FIELD} value={v.firm} onChange={(e) => set({ firm: e.target.value })} placeholder={t("Firm")} aria-label={t("Firm")} />
          <div className="grid grid-cols-3 gap-2">
            <input className={FIELD} value={v.location} onChange={(e) => set({ location: e.target.value })} placeholder={t("City")} aria-label={t("City")} />
            <input className={FIELD} value={v.fee} onChange={(e) => set({ fee: e.target.value })} inputMode="numeric" placeholder={t("Fee (RM)")} aria-label={t("Fee in RM per 30 minutes")} />
            <input className={FIELD} value={v.years} onChange={(e) => set({ years: e.target.value })} inputMode="numeric" placeholder={t("Years")} aria-label={t("Years of experience")} />
          </div>
          <input className={FIELD} value={v.languages} onChange={(e) => set({ languages: e.target.value })} placeholder={t("Languages, separated by commas")} aria-label={t("Languages")} />
          <textarea className={`${FIELD} resize-none`} rows={3} value={v.bio} onChange={(e) => set({ bio: e.target.value })} placeholder={t("Short introduction")} aria-label={t("Introduction")} />
          <p className="pt-1 text-sm font-semibold">{t("Practice areas")}</p>
          <div className="flex flex-wrap gap-2">
            {AREAS.filter((a) => a !== "All").map((a) => <Chip key={a} on={v.areas.includes(a)} onClick={() => set({ areas: v.areas.includes(a) ? v.areas.filter((x) => x !== a) : [...v.areas, a] })}>{t(a)}</Chip>)}
          </div>
          <div className="card space-y-2.5 rounded-2xl p-4 text-sm">
            <p className="font-semibold">{t("Video consultation defaults")}</p>
            <label className="flex items-center gap-2.5">
              <input type="checkbox" checked={v.videoComfortable} onChange={(e) => set({ videoComfortable: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
              {t("Comfortable with 30-min video calls")}
            </label>
            <p className="text-xs text-muted">{t("Demo video room. Recording is disabled.")}</p>
          </div>
          <div className="card flex flex-wrap items-center gap-3 rounded-2xl p-4">
            <Sparkles size={18} className="text-gold" />
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{t("Featured listing · RM 49 / 30 days")}</p><p className="text-xs text-muted">{(featured[rec.id] ?? 0) > now ? t("Active until {date}. Your profile is shown first when clients search.", { date: new Date(featured[rec.id]).toLocaleDateString(locale, { day: "numeric", month: "short" }) }) : t("Show your profile first when clients search. Clients see a Featured label, so it is clearly marked as promoted.")}</p></div>
            <button className={BTN2} onClick={() => setBoost(true)}>{(featured[rec.id] ?? 0) > now ? t("Extend") : t("Feature me")}</button>
          </div>
          {boost && <GatewaySheet amount={49} title={t("Featured listing · 30 days")} payee="MyLawKaki Sdn Bhd" lines={[{ label: t("Featured listing (30 days)"), value: "RM 49.00" }]} onClose={() => setBoost(false)} onSuccess={() => { setFeatured((f) => ({ ...f, [rec.id]: Math.max(f[rec.id] ?? 0, Date.now()) + 30 * 864e5 })); setBoost(false); }} />}
          <label className="block rounded-2xl border border-dashed border-line bg-surface p-4 text-sm">
            <span className="font-semibold">{t("Practising certificate")}</span>
            <span className="block text-xs text-muted">{cert ? t("Selected: {name}", { name: cert }) : t("Uploading a new file sends your profile back for verification. Only the file name is kept in this prototype.")}</span>
            <input type="file" accept=".pdf,image/*" className="mt-2 block text-xs" onChange={(e) => { setSaved(""); setCert(e.target.files?.[0]?.name ?? ""); }} />
          </label>
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          {saved && <p role="status" className="text-sm text-accent">{saved}</p>}
          <button onClick={save} className={`${BTN} w-full`}>{t("Save profile")}</button>
        </div>
      </div>
    </div>
  );
}

export function LawyerApp() {
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState("consultations");
  const [open, setOpen] = useState<string | null>(null);
  const go = (id: string) => withTransition(() => { setTab(id); setOpen(null); });
  const who = user ? { name: user.name, role: user.role ?? "" } : undefined;
  const nav = <BottomNav tab={tab} onChange={go} items={ITEMS} who={who} onSignOut={signOut} />;

  return (
    <div className="flex h-dvh bg-sky text-fg">
      <div className="hidden lg:flex">{nav}</div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1">
          {open ? <Desk key={open} id={open} onBack={() => setOpen(null)} /> : (
            <>
              {tab === "consultations" && <Consultations onOpen={setOpen} />}
              {tab === "calendar" && <Calendar onOpen={setOpen} />}
              {tab === "profile" && <Profile />}
              {tab === "account" && <RoleAccount note="You are signed in as a lawyer. In this prototype lawyers are sample accounts, requests come from users on this browser, and no real money is paid." />}
            </>
          )}
        </div>
        <div className="lg:hidden">{nav}</div>
      </div>
    </div>
  );
}
