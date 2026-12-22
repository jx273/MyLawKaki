"use client";

import { pairedUser, flushPaired, pairedFile } from "@/lib/paired";
import { decryptToBlob } from "@/lib/vault";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Calendar, Clock, EyeOff, MapPin, Mic, MicOff, PhoneOff, Shield, Star, UserPlus, Video, VideoOff } from "lucide-react";
import { currentLawyer, type LawyerRec, useDirectory } from "@/lib/directory";
import { maskForRecipient } from "@/lib/pii";
import { rm } from "@/lib/payments";
import { accountKey, useAccountStored } from "@/lib/account-store";
import { appointmentLabel, availableTimes, canBookScreening, canCancelBooking, holdSlot, isFreeChat, isConfirmed, isFunded, roomStartsAt, SESSION_MS, slotIsFree, withBookingLock } from "@/lib/appointments";
import { usePlan, type PlanState } from "@/lib/plan";
import { readStored, useStored, type Consult, type LawyerMsg } from "@/lib/store";
import { Avatar, PageHeader } from "./LawyersTab";
import { maskCaseFile, type CaseFile } from "@/lib/case";
import { useAuth } from "@/lib/auth";
import { useDocLibrary } from "./CaseBuilder";
import { GatewaySheet, type PaidResult } from "./GatewaySheet";
import { useI18n } from "@/lib/i18n";
import { pushNotif } from "@/lib/notify";
import { CaseView } from "./CaseView";
import { Segmented } from "./Chips";

function formatTimer(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type ChatProps = {
  consult: Consult;
  onChange: (c: Consult) => void;
  onBack: () => void;
  onFindOtherLawyer?: (caseId?: string) => void;
};

export function LawyerChat(props: ChatProps) {
  const { find } = useDirectory();
  const { t } = useI18n();
  const lawyer = find(props.consult.lawyerId);
  if (!lawyer) return <PageHeader title={t("Lawyer unavailable")} onBack={props.onBack} />;
  return <Conversation {...props} lawyer={lawyer} />;
}

function Conversation({ consult, onChange, onBack, onFindOtherLawyer, lawyer: l }: ChatProps & { lawyer: LawyerRec }) {
  const { t, locale } = useI18n();
  const { find } = useDirectory();
  const { user } = useAuth();
  const { state: plan, setState: setPlan } = usePlan();
  const [allConsults, setConsults] = useStored<Consult[]>("mlk-consults", []);
  const [cases] = useAccountStored<CaseFile[]>("mlk-cases", []);
  const [currentCase] = useAccountStored<CaseFile | null>("mlk-mycase", null);
  const personalCase = cases.find((item) => item.id === consult.caseId) ?? (currentCase?.id === consult.caseId ? currentCase : undefined);
  const [pane, setPane] = useState<"chat" | "video">("chat");
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const [library] = useDocLibrary();
  const [sheet, setSheet] = useState<null | "view" | "build" | "feedback" | "schedule" | "proof">(null);
  const [docIds, setDocIds] = useState<string[]>([]);
  const [shareConsent, setShareConsent] = useState(false);
  const [withdrawOthers, setWithdrawOthers] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [selectedAt, setSelectedAt] = useState<number | null>(null);
  const [checkout, setCheckout] = useState<Consult["slotHold"]>();
  const [slotError, setSlotError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const service = consult.serviceFee;
  const total = consult.fee + service;
  const times = availableTimes(l.slots, now).filter((at) => at !== consult.at && slotIsFree(allConsults, consult.id, l.id, at, now));

  const validTime = selectedAt !== null && times.includes(selectedAt);
  const otherRequests = allConsults.filter((other) => !!consult.caseId &&
    other.id !== consult.id && other.caseId === consult.caseId && other.client?.email === consult.client?.email &&
    other.applicationMode === "summary_first" && !other.approached &&
    (other.status === "pending" || other.status === "accepted"));

  // 30-min Video call state
  const [callState, setCallState] = useState<"idle" | "connected" | "ended">("idle");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  // Feedback form state
  const [stars, setStars] = useState(consult.feedback?.stars ?? 5);
  const [fbText, setFbText] = useState(consult.feedback?.text ?? "");

  const isPending = (consult.status ?? "pending") === "pending";
  const isDeclined = consult.status === "declined";
  const isWithdrawn = consult.status === "withdrawn";
  const needsApproach = isFreeChat(consult);
  const canChat = consult.status === "accepted";
  const starts = roomStartsAt(consult);
  const secondsLeft = starts === undefined ? 0 : Math.max(0, Math.ceil((starts + SESSION_MS - now) / 1000));
  const scheduled = isConfirmed(consult) || (consult.status === "done" && isFunded(consult));
  const inPerson = scheduled && consult.meetingMode === "in_person";
  const paidVideo = isConfirmed(consult) && consult.meetingMode === "video";
  const viewingPane = pane === "video" && !paidVideo ? "chat" : pane;
  const caseFile = consult.caseFile && (isConfirmed(consult) || (consult.status === "done" && isFunded(consult)))
    ? maskCaseFile(consult.caseFile, consult.anonymous, consult.hideWorkDetails) : undefined;

  useEffect(() => {
    if (!paidVideo && sheet !== "schedule") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [paidVideo, sheet]);

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [consult.messages.length]);

  const buildAndShare = async () => {
    if (!isConfirmed(consult) || !shareConsent || !docIds.length) return;
    const documents = library.filter((doc) => docIds.includes(doc.id));
    if (documents.length !== docIds.length || !user || currentLawyer(l.id)?.status !== "verified") return;
    const file: CaseFile = {
      id: consult.caseId, createdAt: Date.now(), docs: documents, links: [],
      anonymous: consult.anonymous, hideWorkDetails: consult.hideWorkDetails,
      brief: {
        client: { name: consult.contactShared ? user.name : "Anonymous Client", email: "", phone: "", location: "" },
        employer: { name: consult.workShared ? personalCase?.brief.employer.name ?? "" : "", address: "" },
        employment: { position: "", startDate: "", salary: "", contract: "" },
        issue: { title: consult.topic ?? "Case", category: consult.topic ?? "General", summary: consult.note },
        timeline: [], amount: "", wants: "", openQuestions: [],
        basedOn: { chats: [], documents: documents.length },
      },
    };
    onChange({ ...consult, caseFile: file });
    if (pairedUser()) {
      if(!(await flushPaired())) return;
      try {
        for (const doc of documents) if(doc.enc)
          await pairedFile(doc.enc.fileId,await decryptToBlob(doc.enc.fileId));
      } catch {
        onChange({...consult,caseFile:undefined});
        window.alert("The file could not be shared. Check your connection and try again.");
        return;
      }
    }
    setShareConsent(false);
    setSheet("view");
  };

  const startCheckout = async (useCredit: boolean) => {
    if (!confirmation || !selectedAt || !validTime || busy) return;
    setBusy(true);
    setSlotError("");
    try {
      const held = await withBookingLock(() => {
        const time = Date.now();
        const list = readStored<Consult[]>("mlk-consults", []);
        const latest = list.find((item) => item.id === consult.id);
        const lawyer = currentLawyer(l.id);
        if (!latest || latest.client?.email !== user?.email || latest.lawyerId !== l.id || lawyer?.status !== "verified" || !canBookScreening(latest) || lawyer.videoComfortable === false ||
          !availableTimes(lawyer.slots, time).includes(selectedAt) || !slotIsFree(list, latest.id, l.id, selectedAt, time) ||
          (latest.slotHold && latest.slotHold.until > time)) return undefined;
        const reservation = holdSlot(selectedAt, time);
        setConsults(list.map((item) => item.id === latest.id ? { ...item, slotHold: reservation } : item));
        return reservation;
      });
      if (held && useCredit) {
        const confirmed = await finalizeBooking(held);
        if (!confirmed) {
          clearHold(held);
          setSlotError("The time or plan credit is no longer available.");
        }
      } else if (held) setCheckout(held);
      else setSlotError("That time is no longer available. Choose another time.");
    } finally { setBusy(false); }
  };

  const clearHold = (reservation: Consult["slotHold"]) => {
    if (!reservation) return;
    setConsults((list) => list.map((item) => item.id === consult.id && item.slotHold?.id === reservation.id
      ? { ...item, slotHold: undefined } : item));
  };
  const releaseCheckout = () => {
    clearHold(checkout);
    setCheckout(undefined);
  };

  const finalizeBooking = async (reservation: NonNullable<Consult["slotHold"]>, payment?: PaidResult) => {
    const confirmed = await withBookingLock(() => {
      const time = Date.now();
      const list = readStored<Consult[]>("mlk-consults", []);
      const latest = list.find((item) => item.id === consult.id);
      const lawyer = currentLawyer(l.id);
      if (!latest || latest.client?.email !== user?.email || latest.lawyerId !== l.id || lawyer?.status !== "verified" || !canBookScreening(latest) || lawyer.videoComfortable === false || latest.slotHold?.id !== reservation.id ||
        latest.slotHold.until <= time || !availableTimes(lawyer.slots, time).includes(reservation.at) || !slotIsFree(list, latest.id, l.id, reservation.at, time)) return false;
      const entitlement = readStored<PlanState>(accountKey("mlk-plan", user?.email), { plan: "free", credits: 0 });
      if (!payment && !entitlement.credits) return false;
      const booked: Consult = {
        ...latest, approached: true, meetingMode: "video", at: reservation.at, slot: appointmentLabel(reservation.at, locale),
        selectedDate: undefined, slotHold: undefined, paidWith: payment ? "money" : "credit", paidAt: time,
        payment: payment ? { ...payment, at: time, status: "paid" } : undefined,
        video: { ...latest.video, flowAcceptedByUser: true },
      };
      if (!payment) setPlan({ ...entitlement, credits: entitlement.credits - 1 });
      setConsults(list.map((item) => {
        if (item.id === booked.id) return booked;
        if (withdrawOthers && otherRequests.some((other) => other.id === item.id) && booked.caseId && item.caseId === booked.caseId && item.client?.email === booked.client?.email &&
          item.applicationMode === "summary_first" && !item.approached && (item.status === "pending" || item.status === "accepted")) {
          return { ...item, status: "withdrawn", slotHold: undefined };
        }
        return item;
      }));
      pushNotif({ id: `video-${booked.id}-${time}`, to: lawyer.email, kind: "status", title: "Video appointment booked", body: `${booked.slot} · MYT` });
      return true;
    });
    if (!confirmed) {
      return false;
    }
    setSheet(null);
    return true;
  };

  const confirmBooking = async (payment: PaidResult) => {
    if (!checkout) return false;
    const confirmed = await finalizeBooking(checkout, payment);
    if (!confirmed) {
      clearHold(checkout);
      setSlotError("The hold expired. The sandbox payment was not applied. Choose a new time.");
    }
    return confirmed;
  };

  const withdraw = async () => {
    const paid = isConfirmed(consult);
    const prompt = consult.paidWith === "credit"
      ? "Cancel this video appointment and return one credit?"
      : "Cancel this video appointment and refund the sandbox payment?";
    if (!window.confirm(t(paid ? prompt : "Withdraw this screening request?"))) return;
    await withBookingLock(() => {
      const list = readStored<Consult[]>("mlk-consults", []);
      const latest = list.find((item) => item.id === consult.id);
      if (!latest || (latest.status !== "accepted" && latest.status !== "pending")) return;
      const now = Date.now();
      const confirmed = isConfirmed(latest);
      if (confirmed !== paid || latest.at !== consult.at || latest.paidAt !== consult.paidAt ||
        latest.client?.email !== user?.email || (confirmed && !canCancelBooking(latest, now))) return;
      const refunded = latest.payment ? { ...latest.payment, status: "refunded" as const, refundedAt: now } : undefined;
      if (confirmed && latest.paidWith === "credit") setPlan((state) => ({ ...state, credits: state.credits + 1 }));
      const returnToChat = confirmed && latest.applicationMode === "summary_first";
      const updated: Consult = {
        ...latest, status: returnToChat ? "accepted" : "withdrawn", approached: false,
        at: undefined, selectedDate: undefined, slot: "Time to be arranged",
        meetingMode: undefined, slotHold: undefined, scheduleProposal: undefined,
        paidWith: returnToChat ? "pending" : latest.paidWith,
        payment: returnToChat ? undefined : refunded, caseFile: undefined,
        video: latest.video ? { ...latest.video, startedAt: undefined, lawyerJoinedAt: undefined, proposedDelay: undefined, delayMinutes: 0, delayReason: undefined, flowAcceptedByUser: false, flowAcceptedByLawyer: false } : undefined,
      };
      const archive: Consult[] = returnToChat && refunded ? [{
        ...latest, id: crypto.randomUUID(), status: "withdrawn", payment: refunded, caseFile: undefined, messages: [],
      }] : [];
      setConsults([...archive, ...list.map((item) => item.id === latest.id ? updated : item)]);
      if (confirmed) {
        const lawyer = find(latest.lawyerId);
        if (lawyer) pushNotif({ id: `cancel-${latest.id}-${now}`, to: lawyer.email, kind: "status", title: "Video appointment cancelled", body: returnToChat ? "The client kept the free chat open." : "The appointment is no longer scheduled." });
      }
    });
  };

  const maskForLawyer = (value: string) =>
    maskForRecipient(value, user, personalCase?.brief, !!consult.anonymous, !!consult.hideWorkDetails);

  const send = () => {
    const value = text.trim();
    if (!value || !canChat) return;
    const message: LawyerMsg = {
      id: crypto.randomUUID(), from: "me", text: maskForLawyer(value), at: Date.now(),
    };
    onChange({ ...consult, messages: [...consult.messages, message] });
    setText("");
  };

  const startVideoCall = async () => {
    await withBookingLock(() => {
      const list = readStored<Consult[]>("mlk-consults", []);
      const latest = list.find((item) => item.id === consult.id && item.client?.email === user?.email);
      if (!latest || !isConfirmed(latest) || latest.meetingMode !== "video") return;
      const start = roomStartsAt(latest);
      const time = Date.now();
      if (start === undefined || time < start || time >= start + SESSION_MS) return;
      setNow(time);
      setCallState("connected");
      if (!latest.video?.startedAt) {
        setConsults(list.map((item) => item.id === latest.id ? { ...item, video: { ...item.video, proposedDelay: undefined, startedAt: time } } : item));
      }
    });
  };

  const decideDelay = (approve: boolean) => withBookingLock(() => {
    const list = readStored<Consult[]>("mlk-consults", []);
    const latest = list.find(item => item.id === consult.id && item.client?.email === user?.email);
    const minutes = latest?.video?.proposedDelay;
    const time = Date.now();
    if (!latest?.at || !isConfirmed(latest) || minutes === undefined || minutes !== consult.video?.proposedDelay ||
        latest.at !== consult.at || (roomStartsAt(latest) ?? 0) <= time) return;
    if (approve && (latest.at + minutes * 60000 <= time ||
        !slotIsFree(list, latest.id, latest.lawyerId, latest.at, time, minutes))) {
      setSlotError("The proposed time is no longer available.");
      return;
    }
    setSlotError("");
    setConsults(list.map(item => item.id !== latest.id ? item : { ...item,
      video: { ...item.video, proposedDelay: undefined, delayMinutes: approve ? minutes : item.video?.delayMinutes },
      scheduleProposal: approve ? undefined : item.scheduleProposal }));
  });

  const proposeTime = () => {
    if (!paidVideo || starts === undefined || starts <= now || !selectedAt || !times.includes(selectedAt)) return;
    onChange({ ...consult, scheduleProposal: { at: selectedAt, meetingMode: consult.meetingMode ?? "video", locationNote: consult.locationNote } });
    setSheet(null);
  };

  const submitFeedback = () => {
    if (consult.status !== "done" || !consult.completedAt) return;
    onChange({ ...consult, feedback: { stars, text: fbText.trim(), at: Date.now() } });
    setSheet(null);
  };

  const videoOffered = canBookScreening(consult) && l.videoComfortable !== false && l.status === "verified";
  const textOnly = l.videoComfortable === false || consult.video?.lawyerComfortable === false;
  const delayMins = consult.video?.delayMinutes ?? 0;

  return (
    <div className="relative flex h-full flex-col">
      <PageHeader
        title={l.name}
        onBack={onBack}
        right={
          <div className="flex items-center gap-1.5 pr-1">
            {onFindOtherLawyer && (
              <button
                onClick={() => onFindOtherLawyer(consult.caseId)}
                className="hidden items-center gap-1 rounded-full border border-line px-2.5 py-1.5 text-xs font-medium hover:border-accent sm:inline-flex"
              >
                <UserPlus size={13} />
                {t("Find other lawyer")}
              </button>
            )}
            {caseFile && <button onClick={() => setSheet("view")} className="rounded-full border border-accent px-3 py-1.5 text-xs font-semibold text-accent">
              {t("Shared documents")}
            </button>}
          </div>
        }
      />

      {/* Status + Privacy + Date/Location strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-line bg-accent-soft px-4 py-2 text-xs text-accent">
        <div className="flex flex-wrap items-center gap-2">
          {scheduled && starts !== undefined && <span className="inline-flex items-center gap-1 font-medium">
            <Calendar size={12} />{appointmentLabel(starts, locale)} · MYT
          </span>}
          <span className="inline-flex items-center gap-1">
            {inPerson ? <MapPin size={12} /> : scheduled && <Video size={12} />}
            {inPerson ? (consult.locationNote || t("Location to discuss")) : scheduled && consult.meetingMode === "video" ? t("30-min Video") : t("Text enquiry")}
          </span>
          {consult.anonymous && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold">
              <Shield size={11} />{t("Anonymous")}
            </span>
          )}
          {consult.hideWorkDetails && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-muted">
              <EyeOff size={11} />{t("Work hidden")}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {paidVideo && starts !== undefined && starts > now && <button onClick={() => { setNow(Date.now()); setSelectedAt(null); setSlotError(""); setSheet("schedule"); }} className="font-semibold underline">
            {t("Propose a new time")}
          </button>}
          {((consult.screeningVersion && !isConfirmed(consult) && (isPending || needsApproach)) || (paidVideo && canCancelBooking(consult, now))) && <button onClick={withdraw} className="font-semibold underline">{t(!paidVideo ? "Withdraw request" : (starts ?? 0) <= now ? (consult.video?.startedAt ? "Refund missed appointment" : "Refund unopened demo session") : "Cancel video booking")}</button>}
          {consult.status === "done" && consult.meetingMode === "video" && isFunded(consult) && <button onClick={() => setSheet("proof")} className="font-semibold underline">{t("View appointment record")}</button>}
          {(consult.status === "done" && !!consult.completedAt) && (
            <button onClick={() => setSheet("feedback")} className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 font-semibold text-gold shadow-xs">
              <Star size={11} className="fill-current" />
              {consult.feedback ? t("Rated {n}/5", { n: consult.feedback.stars }) : t("Feedback")}
            </button>
          )}
        </div>
      </div>

      {paidVideo && consult.at && starts && starts > now && consult.video?.proposedDelay !== undefined && (
        <section className="border-b border-line bg-warn-soft px-4 py-3 text-sm">
          <p>{t("Proposed start")} · {appointmentLabel(consult.at + consult.video.proposedDelay * 60000,locale)} MYT</p>
          <div className="flex gap-4 py-1 font-semibold text-accent">
            <button onClick={() => decideDelay(true)}>{t("Accept new start")}</button>
            <button onClick={() => decideDelay(false)}>{t("Keep current time")}</button>
          </div>
          {slotError && <p role="alert">{t(slotError)}</p>}
        </section>
      )}
      {/* Mode Switcher when active */}
      {canChat && (
        <div className="flex items-center justify-center border-b border-line bg-surface px-4 py-2">
          <Segmented<"chat" | "video">
            label="Consultation tools"
            value={viewingPane}
            onChange={setPane}
            options={[
              { id: "chat", label: "Chat box" },
              ...(paidVideo ? [{ id: "video" as const, label: "30m Video" }] : []),
            ]}
          />
        </div>
      )}

      {/* CHAT PANE */}
      {viewingPane === "chat" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <div className="mx-auto flex max-w-2xl flex-col gap-3">
              {isPending && (
                <div className="card rounded-2xl border-l-4 border-l-gold p-4 text-sm">
                  <p className="font-semibold">{t("Summary sent for screening")}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {t("{name} is reviewing your summary. You can chat for free once they agree to talk.", { name: l.name })}
                  </p>
                  {onFindOtherLawyer && (
                    <button onClick={() => onFindOtherLawyer(consult.caseId)} className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                      <UserPlus size={13} />{t("Find other lawyer for this case")}
                    </button>
                  )}
                </div>
              )}

              {isDeclined && (
                <div className="card rounded-2xl border-l-4 border-l-bad p-4 text-sm">
                  <p className="font-semibold text-bad">{t("The lawyer declined this case")}</p>
                  <p className="mt-1 text-xs text-muted">{t(consult.payment?.status === "refunded" || consult.paidWith === "credit" ? "Any payment or credit has been returned. You can send your summary to other lawyers for this case." : "You can send your summary to another lawyer.")}</p>
                  {onFindOtherLawyer && (
                    <button onClick={() => onFindOtherLawyer(consult.caseId)} className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-fg">
                      <UserPlus size={13} />{t("Find other lawyer")}
                    </button>
                  )}
                </div>
              )}

              {isWithdrawn && <p className="card rounded-2xl p-4 text-sm">{t(consult.payment?.status === "refunded" ? "Your video appointment was refunded." : "You withdrew this screening request.")}</p>}
              {needsApproach && (
                <div className="card rounded-2xl border-accent p-4 text-sm">
                  <p className="font-semibold">{t("Free chat is open")}</p>
                  <p className="mt-1 text-muted">{t("Chat is free. A video consultation does not appoint the lawyer to represent you.")}</p>
                  {videoOffered && <button onClick={() => { setNow(Date.now()); setSelectedAt(null); setSlotError(""); setConfirmation(false); setWithdrawOthers(false); setSheet("schedule"); }} className="mt-3 rounded-xl bg-accent px-4 py-2.5 font-semibold text-accent-fg">
                    {t("Book 30-minute video · {amount}", { amount: rm(total) })}
                  </button>}
                  {!videoOffered && <p className="mt-2 text-xs text-muted">{t(textOnly
                    ? "This lawyer is accepting text enquiries only."
                    : "Discuss your case here. Booking opens if the lawyer offers a paid video consultation.")}</p>}
                </div>
              )}
              {consult.screeningQuestion && isPending && (
                <div className="card rounded-2xl p-4 text-sm">
                  <p className="font-semibold">{t("The lawyer asked for more information")}</p>
                  <p className="my-2">{consult.screeningQuestion}</p>
                  <form onSubmit={(event) => {
                    event.preventDefault();
                    if (!text.trim()) return;
                    const masked = maskForLawyer(text.trim());
                    onChange({ ...consult, screeningQuestion: undefined, note: `${consult.note}\n\n${masked}` });
                    setText("");
                  }} className="flex gap-2">
                    <input aria-label={t("Add clarification")} className="min-w-0 flex-1 rounded-xl border border-line px-3 py-2" value={text} maxLength={400} onChange={(event) => setText(event.target.value)} />
                    <button disabled={!text.trim()} className="rounded-xl bg-accent px-4 py-2 text-accent-fg">{t("Send")}</button>
                  </form>
                </div>
              )}
              {consult.scheduleProposal && isConfirmed(consult) && <p className="card rounded-2xl p-3 text-sm">{t("Proposed time awaiting lawyer confirmation")} · {appointmentLabel(consult.scheduleProposal.at, locale)}</p>}
              {isConfirmed(consult) && (
                <div className="card flex flex-wrap gap-2 rounded-2xl p-3 text-xs">
                  <button onClick={() => { setShareConsent(false); setDocIds(consult.caseFile?.docs.map((doc) => doc.id) ?? []); setSheet("build"); }} className="rounded-xl border border-line px-3 py-2 font-semibold">{t("Share selected originals")}</button>
                  {!consult.contactShared && <button onClick={() => window.confirm(t("Share {value} with {name}? This cannot be undone.", { value: user?.name ?? "", name: l.name })) && onChange({ ...consult, anonymous: false, contactShared: true, client: user ? { name: user.name, email: user.email } : consult.client })} className="rounded-xl border border-line px-3 py-2">{t("Share my name with this lawyer")}</button>}
                  {personalCase?.brief.employer.name && !consult.workShared && <button onClick={() => window.confirm(t("Share {value} with {name}? This cannot be undone.", { value: personalCase.brief.employer.name, name: l.name })) && onChange({
                    ...consult, workShared: true,
                    messages: [...consult.messages, { id: crypto.randomUUID(), from: "me", at: Date.now(), text: `Employer: ${personalCase.brief.employer.name}` }],
                  })} className="rounded-xl border border-line px-3 py-2">{t("Share employer name with this lawyer")}</button>}
                </div>
              )}
              {caseFile && (
                <button onClick={() => setSheet("view")} className="self-end rounded-2xl border border-accent bg-accent-soft px-4 py-3 text-left text-sm text-accent">
                  <span className="block font-semibold">{t("Case file shared")}</span>
                  <span className="text-xs">{t(caseFile.docs.length === 1 ? "Brief + {n} document · tap to view" : "Brief + {n} documents · tap to view", { n: caseFile.docs.length })}</span>
                </button>
              )}
              {consult.note && <div className="self-end rounded-2xl bg-user px-4 py-2.5 text-sm"><p className="mb-1 text-xs text-muted">{t("Your summary")}</p>{consult.note}</div>}
              {consult.messages.map((m) => (
                <div key={m.id} className={`pop flex gap-2 ${m.from === "me" ? "justify-end" : ""}`}>
                  {m.from === "lawyer" && <Avatar name={l.name} size={28} />}
                  <div className={`max-w-[80%] rounded-3xl px-4 py-2.5 text-[15px] leading-relaxed ${m.from === "me" ? "rounded-br-lg bg-accent text-accent-fg" : "rounded-bl-lg bg-surface border border-line"}`}>{m.text}</div>
                </div>
              ))}
              <div ref={end} />
            </div>
          </div>

          {canChat && (
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mx-auto flex w-full max-w-2xl items-center gap-2 px-3 pb-3 pt-1">
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Message your lawyer")} aria-label={t("Message your lawyer")} className="flex-1 rounded-full border border-line bg-surface px-5 py-3 text-base outline-none focus:border-accent" />
              <button disabled={!text.trim()} aria-label={t("Send")} className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-fg disabled:opacity-30"><ArrowUp size={20} /></button>
            </form>
          )}
        </div>
      )}

      {/* 30-MIN VIDEO PANE */}
      {viewingPane === "video" && paidVideo && (
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <div className="mx-auto max-w-2xl space-y-4">
            {/* Delay banner */}
            {delayMins > 0 && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-gold/40 bg-warn-soft p-3.5 text-sm text-warn">
                <Clock size={18} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">{t("Video call delay notice: {n} minutes", { n: delayMins })}</p>
                  <p className="text-xs opacity-90">{consult.video?.delayReason || t("See the updated room opening time below.")}</p>
                </div>
              </div>
            )}

            {/* Comfort & Flow acceptance check */}
            <div className="card space-y-2 rounded-2xl p-4 text-sm">
              <p>{t("Demo video room. Recording is disabled.")}</p>
              {consult.video?.lawyerJoinedAt && <p>{t("Lawyer joined")} · {appointmentLabel(consult.video.lawyerJoinedAt, locale)}</p>}
              {consult.at && <p>{t("Room opens")} · {appointmentLabel(consult.at + delayMins * 60_000, locale)} · MYT</p>}
              <button onClick={() => setSheet("proof")} className="font-semibold text-accent">{t("View appointment record")}</button>
            </div>
            <div className="overflow-hidden rounded-3xl bg-[#0b1326] p-4 text-white shadow-lg">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                  <span className={`h-2 w-2 rounded-full ${callState === "connected" ? "bg-emerald-400" : "bg-white/40"}`} />
                  {callState === "idle" ? t("Ready · 30:00 session") : callState === "connected" ? (secondsLeft ? t("Demo · {time} left", { time: formatTimer(secondsLeft) }) : t("Call ended")) : t("Call ended")}
                </span>

              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex aspect-video flex-col items-center justify-center rounded-2xl bg-white/8 p-4 text-center">
                  <Avatar name={l.name} size={56} />
                  <p className="mt-2 text-sm font-semibold">{l.name}</p>
                  <p className="text-xs text-white/60">
                    {callState === "connected"
                      ? t("Simulated room open")
                      : t("Tap Start to begin 30-min video")}
                  </p>
                </div>
                <div className="flex aspect-video flex-col items-center justify-center rounded-2xl bg-white/5 p-4 text-center">
                  <Avatar name={consult.anonymous ? "Anonymous" : (user?.name ?? "You")} size={56} />
                  <p className="mt-2 text-sm font-semibold">{consult.anonymous ? t("You (Anonymous)") : (user?.name ?? t("You"))}</p>
                  <p className="text-xs text-white/60">{camOn ? t("Camera ready") : t("Camera off")} · {micOn ? t("Mic on") : t("Muted")}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button type="button" onClick={() => setMicOn((v) => !v)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label={t("Toggle microphone")}>
                  {micOn ? <Mic size={18} /> : <MicOff size={18} />}
                </button>
                <button type="button" onClick={() => setCamOn((v) => !v)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label={t("Toggle camera")}>
                  {camOn ? <Video size={18} /> : <VideoOff size={18} />}
                </button>
                {callState === "idle" || callState === "ended" ? (
                  <button
                    type="button"
                    disabled={!consult.at || now < consult.at + delayMins * 60_000 || now >= consult.at + (delayMins + 30) * 60_000}
                    onClick={startVideoCall}
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                  >
                    <Video size={16} />
                    {t("Start 30-min Video Call")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCallState("ended")}
                    className="inline-flex items-center gap-2 rounded-full bg-red-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-600"
                  >
                    <PhoneOff size={16} />
                    {t("End call")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHEETS / MODALS */}
      {(sheet === "view" || sheet === "build") && (
        <div className="fixed inset-0 z-50 flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={t("Shared documents")}>
          <PageHeader title={t(sheet === "view" ? "Shared documents" : "Share selected originals")} onBack={() => setSheet(null)} />
          <div className="mx-auto w-full max-w-xl flex-1 space-y-3 overflow-y-auto p-4">
            {sheet === "view" && caseFile && <CaseView c={caseFile} />}
            {sheet === "build" && <>
              <p className="text-sm">{t("Only {name} will receive the originals you select. Check them for names, addresses and other identifying details.", { name: l.name })}</p>
              <p className="font-medium">{t("Case")} · {personalCase?.brief.issue.title ?? consult.topic}</p>
              <p className="text-xs text-muted">{t("This list includes files from all your cases. Original files are not masked.")}</p>
              {library.map((doc) => <label key={doc.id} className="card flex gap-3 rounded-xl p-3 text-sm wrap-anywhere">
                <input type="checkbox" checked={docIds.includes(doc.id)} onChange={(event) => {
                  setDocIds((ids) => event.target.checked ? [...ids, doc.id] : ids.filter((id) => id !== doc.id));
                  setShareConsent(false);
                }} />
                <span>{doc.name}<span className="block text-xs text-muted">
                  {doc.date} · {cases.filter((item) => item.docs.some((file) => file.id === doc.id))
                    .map((item) => item.brief.issue.title).join(" · ") || t("Document library")}
                </span></span>
              </label>)}
            </>}
          </div>
          {sheet === "build" && <div className="mx-auto w-full max-w-xl space-y-2 border-t border-line bg-surface p-3">
            <p className="text-sm font-semibold">{l.name} · {t("{n} selected", { n: docIds.length })}</p>
            <label className="flex gap-2 text-sm"><input type="checkbox" disabled={!docIds.length} checked={shareConsent} onChange={(event) => setShareConsent(event.target.checked)} />{t("I agree to share these originals with this lawyer.")}</label>
            <button disabled={!docIds.length || !shareConsent} onClick={buildAndShare} className="w-full rounded-xl bg-accent px-4 py-2 font-semibold text-accent-fg disabled:opacity-40">{t("Confirm file sharing")}</button>
          </div>}
        </div>
      )}

      {sheet === "schedule" && !videoOffered && !paidVideo && <div role="alert" className="absolute inset-x-2 bottom-20 z-50 rounded-xl border border-line bg-surface p-4 shadow-lg">
        <p>{t("Booking is unavailable. No payment was taken.")}</p>
        <button className="mt-2 font-semibold text-accent" onClick={() => { releaseCheckout(); setSheet(null); }}>{t("Close")}</button>
      </div>}
      {sheet === "schedule" && (videoOffered || paidVideo) && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center" role="dialog" aria-modal="true" aria-label={t("Video appointment")}>
          <div className="max-h-[94dvh] w-full max-w-md space-y-4 overflow-y-auto overscroll-contain rounded-t-3xl bg-surface p-5 sm:rounded-3xl">
            <h2 className="font-display text-xl font-semibold">{t(needsApproach ? "Book a 30-minute video consultation" : "Propose a new time")}</h2>
            <p className="text-sm text-muted">{t("Lawyer availability in Malaysia time (MYT)")}</p>
            {times.length ? <div className="flex flex-wrap gap-2">
              {times.map((at) => <button key={at} disabled={busy} onClick={() => {
                if (selectedAt !== at) {
                  setConfirmation(false);
                  setWithdrawOthers(false);
                  setSlotError("");
                  setSelectedAt(at);
                }
              }} aria-pressed={selectedAt === at} className={`rounded-xl border px-3 py-2 text-sm ${selectedAt === at ? "border-accent bg-accent-soft" : "border-line"}`}>{appointmentLabel(at, locale)}</button>)}
            </div> : <p className="text-sm">{t("No times available. Ask the lawyer in chat.")}</p>}
            <div className="space-y-1 rounded-xl bg-accent-soft p-3 text-sm" aria-live="polite">
              <p className="font-semibold">{l.name} · {t("30-min Video")}</p>
              {validTime && <p>{appointmentLabel(selectedAt, locale)} · MYT</p>}
              {needsApproach && <p>{rm(consult.fee)} + {rm(service)} {t("Service fee (10%)")} = <strong>{rm(total)}</strong></p>}
            </div>
            {selectedAt !== null && !validTime && !slotError && <p role="alert" className="text-sm text-bad">{t("That time is no longer available. Choose another time.")}</p>}
            {needsApproach && <>
              <label className="flex gap-2 text-sm"><input type="checkbox" disabled={!validTime || busy} checked={validTime && confirmation} onChange={(event) => setConfirmation(event.target.checked)} />{t("I agree to a 30-minute video appointment at the selected time.")}</label>
              {otherRequests.length > 0 && <label className="flex gap-2 text-sm"><input type="checkbox" disabled={!validTime || busy} checked={validTime && withdrawOthers} onChange={(event) => setWithdrawOthers(event.target.checked)} /><span>{t("Withdraw my other open requests for this case after booking")}<span className="block text-xs text-muted">
                {otherRequests.map((other) => find(other.lawyerId)?.name).filter(Boolean).join(" · ")}
              </span></span></label>}
            </>}
            {slotError && <p role="alert" className="text-sm text-bad">{t(slotError)}</p>}
            <div className="flex gap-2">
              <button onClick={() => setSheet(null)} className="flex-1 rounded-xl border border-line px-3 py-2 text-sm">{t("Cancel")}</button>
              <button disabled={!validTime || busy || (needsApproach && !confirmation)} onClick={needsApproach ? () => startCheckout(false) : proposeTime} className="flex-1 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-fg disabled:opacity-40">
                {needsApproach ? t("Continue to sandbox payment · {amount}", { amount: rm(total) }) : t("Send time proposal")}
              </button>
              {needsApproach && plan.credits > 0 && <button disabled={!validTime || busy || !confirmation} onClick={() => startCheckout(true)} className="flex-1 rounded-xl border border-accent px-3 py-2 text-sm font-semibold text-accent disabled:opacity-40">{t("Use 1 video credit")}</button>}
            </div>
          </div>
        </div>
      )}

      {sheet === "feedback" && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t("Feedback to lawyer")}>
          <div className="absolute inset-0 bg-black/45" onClick={() => setSheet(null)} />
          <div className="relative w-full max-w-md space-y-4 rounded-t-3xl bg-surface p-6 shadow-xl sm:rounded-3xl">
            <h2 className="font-display text-xl font-semibold">{t("Feedback for {name}", { name: l.name })}</h2>
            <p className="text-xs text-muted">{t("Your feedback is shared privately with this lawyer.")}</p>
            <div className="flex justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setStars(n)} aria-label={t("{n} stars", { n })} className="p-1 text-gold">
                  <Star size={28} fill={n <= stars ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <textarea value={fbText} onChange={(e) => setFbText(e.target.value)} rows={3} placeholder={t("How was the consultation, clarity, and responsiveness?")} className="w-full resize-none rounded-2xl border border-line bg-bg p-3 text-sm outline-none focus:border-accent" />
            <div className="flex gap-2">
              <button onClick={() => setSheet(null)} className="flex-1 rounded-xl border border-line py-2.5 text-sm font-medium">{t("Cancel")}</button>
              <button onClick={submitFeedback} className="flex-1 rounded-xl bg-accent py-2.5 text-sm font-semibold text-accent-fg disabled:opacity-40">{t("Submit feedback")}</button>
            </div>
          </div>
        </div>
      )}

      {sheet === "proof" && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-label={t("Appointment record")}>
          <div className="card w-full max-w-md space-y-3 rounded-2xl p-5">
            <h2 className="font-display text-xl font-semibold">{t("Appointment record")}</h2>
            <p>{l.name} · {starts !== undefined ? appointmentLabel(starts, locale) : t("Time to be arranged")} · MYT</p>
            {consult.payment && <p className="text-sm">{t("Sandbox payment reference")} · {consult.payment.ref}</p>}
            {consult.video?.lawyerJoinedAt && <p className="text-sm">{t("Lawyer joined")} · {appointmentLabel(consult.video.lawyerJoinedAt,locale)}</p>}
            {consult.video?.startedAt && <p className="text-sm">{t("Demo room opened")} · {appointmentLabel(consult.video.startedAt, locale)}</p>}
            <button onClick={() => setSheet(null)} className="rounded-xl border border-line px-4 py-2">{t("Close")}</button>
          </div>
        </div>
      )}

      {checkout && (videoOffered || paidVideo) && (
        <GatewaySheet
          amount={total}
          title={`${l.name} · ${appointmentLabel(checkout.at, locale)} · MYT`}
          payee="MyLawKaki sandbox"
          lines={[{ label: t("30-minute video"), value: rm(consult.fee) }, { label: t("Sandbox service fee"), value: rm(service) }]}
          onClose={releaseCheckout}
          onAuthorize={confirmBooking}
          onSuccess={() => setCheckout(undefined)}
        />
      )}
    </div>
  );
}
