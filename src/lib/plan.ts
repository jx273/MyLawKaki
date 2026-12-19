"use client";

import { useAccountStored } from "./account-store";
import { useEffect, useState } from "react";
import { useStored } from "./store";

export type PlanId = "free" | "ai" | "pro";

export type Plan = {
  id: PlanId;
  name: string;
  price: number; // RM per month (demo prices)
  aiPerDay: number | null; // null = no daily limit
  lawyerCredits: number;
  blurb: string;
  perks: string[];
};

export const PLANS: Plan[] = [
  { id: "free", name: "Free", price: 0, aiPerDay: 10, lawyerCredits: 0, blurb: "Try the AI with a daily limit.", perks: ["10 AI questions per day", "Browse lawyers", "Pay per lawyer consultation"] },
  { id: "ai", name: "AI Plus", price: 19, aiPerDay: null, lawyerCredits: 0, blurb: "For people who only want the AI.", perks: ["Unlimited AI questions", "Saved history and case file", "Pay per lawyer consultation"] },
  { id: "pro", name: "AI + Lawyer", price: 79, aiPerDay: null, lawyerCredits: 2, blurb: "AI plus real lawyer time.", perks: ["Unlimited AI questions", "2 lawyer consultations (30 min) each month", "Saved history and case file"] },
];

export const GUEST_AI_PER_DAY = 3;

export type PlanState = { plan: PlanId; credits: number };
export type Usage = { date: string; count: number };

export const today = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);

export function usePlan() {
  const [state, setState] = useAccountStored<PlanState>("mlk-plan", { plan: "free", credits: 0 });
  const [usage, setUsage] = useAccountStored<Usage>("mlk-usage", { date: "", count: 0 });
  const [day, setDay] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setDay(today()), []);
  const used = day && usage.date === day ? usage.count : 0;
  return { state, setState, used, setUsage };
}

export function limitFor(signedIn: boolean, plan: PlanId, plans: Plan[] = PLANS): number | null {
  if (!signedIn) return GUEST_AI_PER_DAY;
  return plans.find((p) => p.id === plan)!.aiPerDay;
}

export type PlanEdit = { price: number; aiPerDay: number | null; lawyerCredits: number };

function perksFor(p: Plan): string[] {
  return [
    p.aiPerDay === null ? "Unlimited AI questions" : `${p.aiPerDay} AI questions per day`,
    p.lawyerCredits > 0 ? `${p.lawyerCredits} lawyer consultation${p.lawyerCredits > 1 ? "s" : ""} (30 min) each month` : "Pay per lawyer consultation",
    p.price > 0 ? "Saved history and case file" : "Browse lawyers",
  ];
}

/** Keep any plan overrides saved by an earlier version of the prototype. */
export function usePlans() {
  const [edits] = useStored<Partial<Record<PlanId, PlanEdit>>>("mlk-plan-edits", {});
  const plans = PLANS.map((p) => {
    const e = edits[p.id];
    const m = e ? { ...p, ...e } : p;
    return e ? { ...m, perks: perksFor(m) } : m;
  });
  return { plans };
}
