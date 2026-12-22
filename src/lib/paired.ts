// One invitation per role. Keep the token and role view out of local demo data.
import type { User } from "./auth";
type Data = Record<string, unknown>;
const keys = new Set([
  "mlk-consults",
  "mlk-lawyers",
  "mlk-featured",
  "mlk-updates",
  "mlk-drafts",
  "mlk-accounts",
  "mlk-plan:client@paired.example",
  "mlk-invoices",
]);
const KEY = "paired-role";
let token = "",
  version = -1,
  data: Data = {},
  buffer: Data = {},
  running: Promise<boolean> | undefined;
let user: User | undefined;
export function pairedUser() {
  return user;
}
export const pairedKey = (k: string) => !!token && keys.has(k);
export const pairedRead = (k: string) => data[k];
export const localKey = (k: string) =>
  token ? "paired:" + user?.email + ":" + k : k;
export function exitPair() {
  sessionStorage.removeItem(KEY);
  location.replace(location.pathname);
}
function notify(text: string) {
  window.dispatchEvent(new CustomEvent("paired-status", { detail: text }));
}
function apply(state: Data) {
  const old = data;
  data = state;
  for (const k of keys)
    if (JSON.stringify(old[k]) !== JSON.stringify(state[k]))
      window.dispatchEvent(new Event("mlk:" + k));
}
async function exchange(changes?: Data): Promise<boolean> {
  try {
    const response = await fetch("/api/demo", {
      method: "POST",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ version, changes }),
      signal: AbortSignal.timeout(9000),
    });
    if ((response.status === 401 || response.status === 403) && user) {
      exitPair();
      return false;
    }
    if (!response.ok && response.status !== 409) throw Error();
    const next = await response.json();
    if (!changes && Object.keys(buffer).length) return true;
    user = next.user;
    version = next.rev;
    if (response.status === 409) {
      buffer = {};
      apply(next.state);
      notify(
        "Another participant updated the record. Your change was not saved. Please retry.",
      );
      return false;
    }
    if (next.state) apply({ ...next.state, ...buffer });
    if (changes) notify("");
    return true;
  } catch {
    if (changes) {
      buffer = {};
      version = -1;
    }
    notify(
      "Unable to confirm shared changes. Reload to check the saved record.",
    );
    return false;
  }
}
export async function flushPaired(): Promise<boolean> {
  if (!token) return true;
  if (running) {
    const ok = await running;
    return ok && (!Object.keys(buffer).length || flushPaired());
  }
  if (!Object.keys(buffer).length) return true;
  const changes = buffer;
  buffer = {};
  running = exchange(changes).finally(() => {
    running = undefined;
  });
  const ok = await running;
  return ok && (!Object.keys(buffer).length || flushPaired());
}
export function pairedWrite(k: string, value: unknown) {
  data[k] = value;
  buffer[k] = value;
  queueMicrotask(() => void flushPaired());
}
let initial: Promise<boolean> | undefined;
export function enterPair() {
  const invite = new URLSearchParams(location.hash.slice(1)).get("pair");
  if (invite) {
    sessionStorage.setItem(KEY, invite);
    history.replaceState(null, "", location.pathname);
  }
  token = sessionStorage.getItem(KEY) ?? "";
  if (!token) return Promise.resolve(true);
  if (!initial) initial = exchange();
  return initial;
}
export function pollPair() {
  if (!token || !user) return;
  const interval = setInterval(() => {
    if (!running && !Object.keys(buffer).length)
      running = exchange().finally(() => {
        running = undefined;
      });
  }, 1100);
  return () => clearInterval(interval);
}
export async function pairedFile(id: string, blob?: Blob) {
  const r = await fetch("/api/demo", {
    method: "POST",
    cache: "no-store",
    body: blob,
    headers: {
      Authorization: "Bearer " + token,
      "X-MLK-File": id,
      "X-MLK-Upload": blob ? "1" : "0",
    },
  });
  if (!r.ok)
    throw Error("File unavailable. Check the current grant and connection.");
  return r.blob();
}
