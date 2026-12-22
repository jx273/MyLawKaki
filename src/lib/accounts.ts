"use client";

import { pairedUser } from "./paired";
import { useStored } from "./store";
import type { Role } from "./auth";

export type Account = { email: string; name: string; role: Role; status: "active" | "suspended" };

const seed: Account[] = [
  { email: "aina@example.com", name: "Aina Zulkifli", role: "user", status: "active" },
  { email: "raj@example.com", name: "Raj Kumar", role: "user", status: "active" },
  { email: "siti@example.com", name: "Siti Hajar", role: "user", status: "active" },
  { email: "kevin@example.com", name: "Kevin Ong", role: "user", status: "active" },
  { email: "aiman@example.com", name: "Aiman Hakim", role: "user", status: "active" },
  { email: "farah@example.com", name: "Farah Aziz", role: "user", status: "active" },
  { email: "spam@example.com", name: "Test Spammer", role: "user", status: "suspended" },
  { email: "l1@sample.mylawkaki.demo", name: "Nurul Aisyah Rahman", role: "lawyer", status: "active" },
  { email: "l2@sample.mylawkaki.demo", name: "Daniel Tan Wei Ming", role: "lawyer", status: "active" },
];

export function useAccounts() {
  const [stored, setStored] = useStored<Account[]>("mlk-accounts", []);
  const records:Account[]=pairedUser()?[{email:"client@paired.example",name:"Demo client",role:"user",status:"active"}]:seed;
  const all = [...records.map((s) => stored.find((x) => x.email === s.email) ?? s), ...stored.filter((x) => !records.some((s) => s.email === x.email))];
  const upsert = (a: Account) => setStored((p) => [...p.filter((x) => x.email !== a.email), a]);
  const isSuspended = (email: string) => all.find((a) => a.email === email)?.status === "suspended";
  return { all, upsert, isSuspended };
}
