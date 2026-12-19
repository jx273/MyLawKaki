"use client";

import { LAWYERS, SLOTS, type Lawyer } from "./lawyers";
import { readStored, useStored } from "./store";

export type LawyerStatus = "pending" | "verified" | "rejected";
export type LawyerRec = Lawyer & {
  email: string;
  status: LawyerStatus;
  certificate: string;
  reason?: string;
  submittedAt: number; // 0 = sample data
  reviewedAt?: number;
  barBody?: string; // Malaysian Bar, Sabah Law Association or Advocates' Association of Sarawak
  barNo?: string;
  admitted?: number; // year admitted to the Bar
  agreedAt?: number; // when the lawyer accepted the platform agreement
};

const samples: LawyerRec[] = LAWYERS.map((l) => ({
  ...l,
  email: `${l.id}@sample.mylawkaki.demo`,
  status: "verified" as const,
  certificate: "practising-certificate.pdf",
  submittedAt: 0,
}));

/** Two sample applications so the administrator has something to verify. */
const pending: LawyerRec[] = [
  { id: "p1", name: "Wong Mei Ling", firm: "Wong & Associates", areas: ["Unpaid wages", "Overtime and leave"], location: "Ipoh", years: 7, rating: 0, reviews: 0, fee: 100, languages: ["English", "Mandarin"], bio: "Helps employees recover unpaid wages and overtime.", slots: SLOTS, email: "p1@sample.mylawkaki.demo", status: "pending", certificate: "wong-mei-ling-practising-certificate.pdf", submittedAt: 0 },
  { id: "p2", name: "Kumar Selvam", firm: "Selvam Legal", areas: ["Dismissal", "Contracts"], location: "Seremban", years: 3, rating: 0, reviews: 0, fee: 70, languages: ["English", "Tamil", "Bahasa Melayu"], bio: "Early-career lawyer focusing on dismissal and contract questions.", slots: SLOTS, email: "p2@sample.mylawkaki.demo", status: "pending", certificate: "kumar-selvam-certificate.pdf", submittedAt: 0 },
];

const base = [...samples, ...pending];

// Recheck the stored status at submission, even if another tab changed it.
export function currentLawyer(id: string) {
  return readStored<LawyerRec[]>("mlk-lawyers", []).find((l) => l.id === id) ?? base.find((l) => l.id === id);
}

/** All lawyers on the platform. Edits and new registrations are kept in localStorage (prototype only). */
export function useDirectory() {
  const [stored, setStored] = useStored<LawyerRec[]>("mlk-lawyers", []);
  const all = [...base.map((b) => stored.find((s) => s.id === b.id) ?? b), ...stored.filter((s) => !base.some((b) => b.id === s.id))];
  const verified = all.filter((l) => l.status === "verified");
  const find = (id: string) => all.find((l) => l.id === id);
  const upsert = (rec: LawyerRec) => setStored((prev) => [...prev.filter((x) => x.id !== rec.id), rec]);
  return { all, verified, find, upsert };
}
