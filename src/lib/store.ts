"use client";

import { useEffect, useState } from "react";
import type { CaseFile } from "./case";
import type { ChatMessage } from "./types";
import { pairedKey, pairedRead, pairedWrite, localKey } from "./paired";
import { seedIfNeeded } from "./seed";

export type SavedChat = { id: string; title: string; persona?: "employee" | "employer"; updated: number; messages: ChatMessage[] };
export type LawyerMsg = { id: string; from: "me" | "lawyer"; text: string; at: number };
export type VideoMeta = {
  lawyerComfortable?: boolean;
  flowAcceptedByUser?: boolean;
  flowAcceptedByLawyer?: boolean;
  userRequestedRecord?: boolean;
  delayMinutes?: number;
  delayReason?: string;
  proposedDelay?: number;
  startedAt?: number;
  lawyerJoinedAt?: number;
  proofId?: string;
  proofAt?: number;
};

export type ConsultFeedback = {
  stars: number;
  text: string;
  at: number;
};

export type Consult = {
  id: string;
  lawyerId: string;
  slot: string;
  fee: number;
  serviceFee: number;
  paidAt: number;
  note: string;
  paidWith: "money" | "credit" | "pending";
  /** Payment record from the (sandbox) payment gateway. */
  payment?: { ref: string; receipt: string; method: string; amount: number; at: number; status: "paid" | "refunded" | "disputed"; refundedAt?: number };
  /** When the consultation takes place. */
  at?: number;
  /** Practice area of the case, used by the lawyer's earnings charts. */
  topic?: string;
  /** Links consultation to a case in the user's case list. */
  caseId?: string;
  caseTitle?: string;
  /** Privacy flags chosen by the user. */
  anonymous?: boolean;
  hideWorkDetails?: boolean;
  /** Explicit date & meeting mode / location discussion. */
  selectedDate?: string;
  meetingMode?: "text" | "video" | "in_person";
  locationNote?: string;
  /** A reviewed summary opens screening. An explicit lawyer offer after free chat enables booking. */
  applicationMode?: "summary_first" | "direct";
  approached?: boolean;
  /** Video availability, delay and simulated room-opening time. */
  video?: VideoMeta;
  /** Client rating & written feedback submitted for the lawyer. */
  feedback?: ConsultFeedback;
  caseFile?: CaseFile;
  messages: LawyerMsg[];
  client?: { name: string; email: string };
  status?: "pending" | "accepted" | "declined" | "done" | "withdrawn";
  completedAt?: number;
  screeningVersion?: 1;
  screeningQuestion?: string;
  slotHold?: { id: string; at: number; until: number };
  scheduleProposal?: { at: number; meetingMode: "text" | "video" | "in_person"; locationNote?: string };
  contactShared?: boolean;
  workShared?: boolean;
  /** True once a real lawyer account has replied, so the demo auto-replies stop. */
  lawyerActive?: boolean;
};

export function readStored<T>(key: string, fallback: T): T {
  if (pairedKey(key)) return (pairedRead(key) as T) ?? fallback;
  if (localKey(key) === key) seedIfNeeded();
  try {
    const raw = localStorage.getItem(localKey(key));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Isolate paired records from the standalone demonstration. */
export function useStored<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [snapshot, setSnapshot] = useState({ key, value: initial });
  useEffect(() => {
    const refresh = () => setSnapshot({ key, value: readStored(key, initial) });
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === localKey(key) || event.key === null) refresh();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(`mlk:${key}`, refresh);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(`mlk:${key}`, refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = (v: T | ((p: T) => T)) => {
    const next = typeof v === "function" ? (v as (p: T) => T)(readStored(key, initial)) : v;
    if (pairedKey(key)) pairedWrite(key,next);
    else try { localStorage.setItem(localKey(key), JSON.stringify(next)); } catch {}
    setSnapshot({ key, value: next });
    window.dispatchEvent(new Event(`mlk:${key}`));
  };
  return [snapshot.key === key ? snapshot.value : initial, set];
}
