"use client";

import { useAuth } from "./auth";
import { useStored, type Consult } from "./store";

export const statusOf = (c: Consult) => c.status ?? "pending";

/** Consultations that belong to the signed-in lawyer. */
export function useMine() {
  const { user } = useAuth();
  const [consults, setConsults] = useStored<Consult[]>("mlk-consults", []);
  const mine = consults.filter((c) => c.lawyerId === user?.lawyerId);
  return { mine, setConsults };
}

export type Review = { id: string; lawyerId: string; client: string; stars: number; text: string; at: number; topic: string; reply?: string };
export const DEFAULT_REVIEWS: Omit<Review, "lawyerId">[] = [
  { id: "r1", client: "Siti H.", stars: 5, text: "Explained everything clearly and helped me file within the deadline. Very patient.", at: Date.now() - 20 * 864e5, topic: "Dismissal", reply: "Thank you Siti, glad it worked out." },
  { id: "r2", client: "Aina Z.", stars: 5, text: "Got my unpaid salary back after the demand letter. Quick replies.", at: Date.now() - 12 * 864e5, topic: "Unpaid wages" },
  { id: "r3", client: "Raj K.", stars: 4, text: "Good advice. I wish the session was a little longer.", at: Date.now() - 9 * 864e5, topic: "Workplace disputes" },
  { id: "r4", client: "Kevin O.", stars: 5, text: "Read my case file before the call, which saved a lot of time.", at: Date.now() - 4 * 864e5, topic: "Dismissal" },
  { id: "r5", client: "Mei Ling T.", stars: 3, text: "Helpful but the reply took a day.", at: Date.now() - 2 * 864e5, topic: "Contracts" },
];
