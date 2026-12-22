"use client";

import { localKey, pairedUser } from "./paired";
import { useAuth } from "./auth";
import { useUpdateStore } from "./content";
import { useStored } from "./store";

export const TOPIC_OPTIONS = ["Wages", "Leave", "Termination", "Contracts"];

/** What the user chooses to be told about. Every switch is the user's own choice. */
export type Prefs = {
  law: boolean; // new law updates
  topics: string[]; // which topics of law updates
  lawyer: boolean; // replies from the lawyer
  status: boolean; // request accepted, declined, or completed
  plan: boolean; // question limit and plan reminders
  inApp: boolean;
  email: boolean; // simulated in the prototype
  digest: "instant" | "weekly";
};

export const DEFAULT_PREFS: Prefs = { law: true, topics: TOPIC_OPTIONS, lawyer: true, status: true, plan: true, inApp: true, email: false, digest: "instant" };

export type NotifKind = "law" | "lawyer" | "status" | "plan";
export type Notif = { id: string; to: string; kind: NotifKind; topic?: string; title: string; body: string; at: number };

const KEY = "mlk-notifs";

/** Add a notification for one account. Safe to call from any screen. */
export function pushNotif(n: Omit<Notif, "at">) {
  try {
    if (pairedUser() && n.to !== pairedUser()?.email) return;
    const list: Notif[] = JSON.parse(localStorage.getItem(localKey(KEY)) ?? "[]");
    if (list.some((x) => x.id === n.id)) return;
    localStorage.setItem(localKey(KEY), JSON.stringify([{ ...n, at: Date.now() }, ...list].slice(0, 100)));
    window.dispatchEvent(new Event(`mlk:${KEY}`));
  } catch {}
}

export function usePrefs() {
  const { user } = useAuth();
  const who = user?.email ?? "guest";
  const [all, setAll] = useStored<Record<string, Prefs>>("mlk-prefs", {});
  const prefs = { ...DEFAULT_PREFS, ...(all[who] ?? {}) };
  const setPrefs = (p: Partial<Prefs>) => setAll((a) => ({ ...a, [who]: { ...DEFAULT_PREFS, ...(a[who] ?? {}), ...p } }));
  return { prefs, setPrefs, who };
}

export type Item = Notif & { unread: boolean };

/** The inbox of the current user, already filtered by the choices the user made. */
export function useInbox() {
  const { user } = useAuth();
  const { prefs, who } = usePrefs();
  const { published } = useUpdateStore();
  const [stored] = useStored<Notif[]>(KEY, []);
  const [reads, setReads] = useStored<Record<string, string[]>>("mlk-reads", {});
  const seen = new Set(reads[who] ?? []);

  const law: Notif[] = prefs.law
    ? published
        .filter((u) => prefs.topics.includes(u.topic))
        .slice(0, 6)
        .map((u) => ({ id: `law-${u.id}`, to: who, kind: "law" as const, topic: u.topic, title: u.title, body: u.summary, at: 0 }))
    : [];
  const mine = stored.filter((n) => (n.to === who || n.to === "*") && ((n.kind === "lawyer" && prefs.lawyer) || (n.kind === "status" && prefs.status) || (n.kind === "plan" && prefs.plan)));
  const items: Item[] = prefs.inApp && user ? [...mine, ...law].map((n) => ({ ...n, unread: !seen.has(n.id) })) : [];
  const unread = items.filter((i) => i.unread).length;
  const markRead = (ids: string[]) => setReads((r) => ({ ...r, [who]: [...new Set([...(r[who] ?? []), ...ids])] }));
  return { items, unread, markRead, markAll: () => markRead(items.map((i) => i.id)) };
}
