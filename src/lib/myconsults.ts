"use client";

import { useAuth } from "./auth";
import { useStored, type Consult } from "./store";

/** The signed-in user's consultations. */
export function useMyConsults(): Consult[] {
  const { user } = useAuth();
  const [all] = useStored<Consult[]>("mlk-consults", []);
  const mine = all.filter((c) => !!user && c.client?.email === user.email);
  return mine.sort((a, b) => b.paidAt - a.paidAt);
}
