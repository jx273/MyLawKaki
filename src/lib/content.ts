"use client";

import { useStored } from "./store";
import type { LawUpdate } from "./updates";
import { UPDATES } from "./updates";

const JTKSM = "https://jtksm.gov.my/en/services/registration-place-employment/acts-guidelines";

// Demonstration drafts available for administrator review.
const DRAFT_POOL: LawUpdate[] = [
  { id: "x1", topic: "Wages", date: "Collected from an official notice (sample)", title: "Sample draft: notice about a wage-related order", summary: "A sample draft that the system collected from an official source. The administrator checks it before it is published.", why: "Explain in one or two sentences who is affected and what they should check.", url: JTKSM },
  { id: "x2", topic: "Leave", date: "Collected from an official notice (sample)", title: "Sample draft: updated guidance on rest days", summary: "A second sample draft about rest days and public holidays.", why: "Say what changes for employees and employers.", url: JTKSM },
  { id: "x3", topic: "Contracts", date: "Collected from an official notice (sample)", title: "Sample draft: model contract of service reminder", summary: "A third sample draft about written contracts.", why: "Remind users to keep a signed copy of their contract.", url: JTKSM },
];

export function useUpdateStore() {
  const [published, setPublished] = useStored<LawUpdate[]>("mlk-updates", UPDATES);
  const [drafts, setDrafts] = useStored<LawUpdate[]>("mlk-drafts", DRAFT_POOL);
  return { published, setPublished, drafts, setDrafts };
}
