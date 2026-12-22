import type { Consult } from "./store";

export const SESSION_MS = 30 * 60_000;
const HOLD_MS = 10 * 60_000;
const KL_OFFSET = 8 * 60 * 60_000;
const DAY = 24 * 60 * 60_000;

export function availableTimes(labels: string[], now: number): number[] {
  const local = new Date(now + KL_OFFSET);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - KL_OFFSET;
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const times = labels.flatMap((label) => {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}\+08:00$/.test(label)) {
      const at = Date.parse(label);
      if (!Number.isFinite(at) || at <= now) return [];
      // Date.parse silently normalises impossible dates such as 31 February.
      return new Date(at + KL_OFFSET).toISOString().slice(0, 16) === label.slice(0, 16) ? [at] : [];
    }
    const parts = /^(Today|Tomorrow|Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d{1,2}):(\d{2}) (AM|PM)$/.exec(label);
    if (!parts) return [];
    const [, day, hour, minute, period] = parts;
    if (+hour < 1 || +hour > 12 || +minute > 59) return [];
    const distance = day === "Today" ? 0 : day === "Tomorrow" ? 1 : (weekdays.indexOf(day) - local.getUTCDay() + 7) % 7;
    const time = midnight + distance * DAY + ((Number(hour) % 12) + (period === "PM" ? 12 : 0)) * 3_600_000 + Number(minute) * 60_000;
    return time > now ? [time] : [];
  });
  return [...new Set(times)].sort((a, b) => a - b);
}

export function appointmentLabel(at: number, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: "Asia/Kuala_Lumpur", weekday: "short", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit",
  }).format(at);
}

export function isFreeChat(c: Consult) {
  return c.status === "accepted" && c.applicationMode === "summary_first" && !c.approached;
}

export function hasDiscussed(c: Consult) {
  return c.messages.some((m) => m.from === "me" && m.text.trim()) &&
    c.messages.some((m) => m.from === "lawyer" && m.text.trim());
}

// Profile availability alone never authorises checkout on a specific enquiry.
export function canBookScreening(c: Consult) {
  return isFreeChat(c) && hasDiscussed(c) && c.video?.lawyerComfortable !== false &&
    c.video?.flowAcceptedByLawyer === true;
}

export function isFunded(c: Consult) {
  return c.paidWith === "credit" || (c.paidWith === "money" && c.payment?.status === "paid");
}

export function isConfirmed(c: Consult) {
  return c.status === "accepted" && isFunded(c) && (c.applicationMode !== "summary_first" || !!c.approached);
}

export function roomStartsAt(c: Consult) {
  return c.at === undefined ? undefined : c.at + (c.video?.delayMinutes ?? 0) * 60_000;
}

export function inWindow(c: Consult, now: number) {
  const start = roomStartsAt(c);
  return isConfirmed(c) && start !== undefined && now >= start && now < start + SESSION_MS;
}

export function bothJoined(c: Consult) {
  const start = roomStartsAt(c);
  return start !== undefined && [c.video?.startedAt, c.video?.lawyerJoinedAt].every(
    time => time !== undefined && time >= start && time < start + SESSION_MS);
}

export function canCancelBooking(c: Consult, now: number) {
  const start = roomStartsAt(c);
  if (!isConfirmed(c) || start === undefined || bothJoined(c)) return false;
  return now < start || (!!c.screeningVersion && c.meetingMode === "video" && now >= start + SESSION_MS);
}

export function slotIsFree(list: Consult[], id: string, lawyerId: string, at: number, now: number, delayMinutes = 0) {
  if (!Number.isFinite(at) || !Number.isFinite(delayMinutes) || delayMinutes < 0) return false;
  const email = list.find((c) => c.id === id)?.client?.email?.trim().toLowerCase();
  const end = at + SESSION_MS + delayMinutes * 60_000;
  // Reserve both participants until the delayed session ends. Adjacent slots are valid.
  return !list.some((c) => {
    if (c.id === id) return false;
    const sameClient = !!email && email === c.client?.email?.trim().toLowerCase();
    if (!sameClient && c.lawyerId !== lawyerId) return false;

    const reserved = isConfirmed(c) || ((c.status ?? "pending") === "pending" && isFunded(c));
    if (reserved && c.at !== undefined && c.at < end && at < roomStartsAt(c)! + SESSION_MS) return true;
    const hold = c.slotHold;
    return !!hold && hold.until > now && hold.at < end && at < hold.at + SESSION_MS;
  });
}

export function holdSlot(at: number, now: number) {
  return { id: crypto.randomUUID(), at, until: now + HOLD_MS };
}

/** Serialises demo booking writes across tabs of this browser when Web Locks is available. */
export async function withBookingLock<T>(update: () => T): Promise<T> {
  const commit=async()=>{
    const {pairedUser,flushPaired}=await import("./paired");
    if(pairedUser() && !(await flushPaired())) return undefined as T;
    const result=update();
    if(pairedUser() && !(await flushPaired())) return undefined as T;
    return result;
  };
  if (navigator.locks) return navigator.locks.request("mlk-appointment", commit);
  return commit();
}
