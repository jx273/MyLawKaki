import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { isDeepStrictEqual as equal } from "node:util";
import type { Consult } from "@/lib/store";
import type { LawyerRec } from "@/lib/directory";
import type { User } from "@/lib/auth";
import { LAWYERS } from "@/lib/lawyers";
import {
  availableTimes,
  bothJoined,
  canBookScreening,
  canCancelBooking,
  hasDiscussed,
  inWindow,
  isConfirmed,
  roomStartsAt,
  SESSION_MS,
  slotIsFree,
} from "@/lib/appointments";

// An opt-in, invitation-only workspace for one synthetic client and the sample lawyers.
const client = {
  role: "user",
  name: "Demo client",
  email: "client@paired.example",
} as const;
const people: User[] = [
  client,
  { role: "admin", name: "Administrator", email: "admin@paired.example" },
  ...LAWYERS.map((l) => ({
    role: "lawyer" as const,
    lawyerId: l.id,
    email: l.id + "@sample.mylawkaki.demo",
    name: l.name,
  })),
];
const consults = "mlk-consults",
  profiles = "mlk-lawyers",
  plan = "mlk-plan:" + client.email;
const adminKeys = ["mlk-updates", "mlk-accounts", "mlk-drafts"];
type State = Record<string, unknown>;
const rows = (s: State) => (s[consults] ?? []) as Consult[];
const lawyers = (s: State) => (s[profiles] ?? []) as LawyerRec[];
const verified = (s: State, id: string) =>
  (lawyers(s).find((l) => l.id === id)?.status ?? "verified") === "verified" &&
  LAWYERS.some((l) => l.id === id);
const assertValid = (ok: unknown) => {
  if (!ok) throw Error("Rejected change");
};
const time = (c: Consult) => roomStartsAt(c) ?? 0;

function visible(s: State, u: User) {
  const v: State = {};
  for (const key of [profiles, "mlk-updates", "mlk-featured"])
    if (key in s) v[key] = s[key];
  if (u.role === "admin") {
    for (const key of [...adminKeys, "mlk-invoices"])
      if (key in s) v[key] = s[key];
    v[consults] = rows(s)
      .filter((c) => c.payment)
      .map(({ id, lawyerId, payment }) => ({ id, lawyerId, payment }));
  } else if (u.role === "lawyer") {
    v[consults] = rows(s)
      .filter((c) => c.lawyerId === u.lawyerId && verified(s, c.lawyerId))
      .map((c) => ({
        ...c,
        client: {
          name: c.anonymous ? "Anonymous Client" : c.client?.name,
          email: "",
        },
        caseFile:
          isConfirmed(c) || c.status === "done" ? c.caseFile : undefined,
      }));
  } else {
    v[consults] = rows(s);
    for (const key of [plan, "mlk-invoices"]) if (key in s) v[key] = s[key];
  }
  return v;
}

function sameExcept(a: object, b: object, allowed: string[]) {
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (!allowed.includes(k))
      assertValid(equal(Reflect.get(a, k), Reflect.get(b, k)));
}

function changeConsult(
  s: State,
  u: User,
  old: Consult,
  next: Consult,
  now: number,
): Consult {
  const isLawyer = u.role === "lawyer";
  assertValid(
    old.lawyerId === next.lawyerId &&
      old.caseId === next.caseId &&
      (!isLawyer || u.lawyerId === old.lawyerId),
  );
  const a = old.video ?? {},
    b = next.video ?? {};
  const adding = next.messages.slice(old.messages.length);
  assertValid(equal(next.messages.slice(0, old.messages.length), old.messages));
  if (adding.length)
    assertValid(
      old.status === "accepted" &&
        adding.every(
          (m) => m.from === (isLawyer ? "lawyer" : "me") && m.text.trim(),
        ),
    );
  const before = isConfirmed(old),
    after = isConfirmed(next);
  if (isLawyer) {
    assertValid(verified(s, old.lawyerId));
    sameExcept(old, next, [
      "status",
      "lawyerActive",
      "screeningQuestion",
      "video",
      "messages",
      "slotHold",
      "scheduleProposal",
      "at",
      "selectedDate",
      "slot",
      "completedAt",
    ]);
    if (old.status !== next.status) {
      assertValid(
        (old.status === "pending" &&
          ["accepted", "declined"].includes(next.status!)) ||
          (before &&
            next.status === "done" &&
            bothJoined(old) &&
            now >= time(old) + SESSION_MS),
      );
      if (next.status === "done") next.completedAt = now;
    }
    if (old.status === next.status)
      assertValid(next.completedAt === old.completedAt);
    if (next.at !== old.at) {
      assertValid(!b.proposedDelay && !b.delayMinutes);
      assertValid(
        before &&
          next.at === old.scheduleProposal?.at &&
          next.at &&
          now < time(old),
      );
      assertValid(
        availableTimes(
          (lawyers(s).find((l) => l.id === next.lawyerId) ??
            LAWYERS.find((l) => l.id === next.lawyerId))!.slots,
          now,
        ).includes(next.at!),
      );
    }
    if (next.scheduleProposal)
      assertValid(equal(next.scheduleProposal, old.scheduleProposal));
    sameExcept(a, b, [
      "lawyerJoinedAt",
      "proposedDelay",
      "flowAcceptedByLawyer",
      "lawyerComfortable",
      ...(old.at !== next.at ? ["delayMinutes"] : []),
    ]);
    if (a.lawyerJoinedAt !== b.lawyerJoinedAt) {
      assertValid(!a.lawyerJoinedAt && inWindow(old, now));
      b.lawyerJoinedAt = now;
    }
    if (b.proposedDelay !== undefined && b.proposedDelay !== a.proposedDelay) {
      assertValid(
        before &&
          now < time(old) &&
          [0, 5, 10, 15].includes(b.proposedDelay) &&
          slotIsFree(
            rows(s),
            old.id,
            old.lawyerId,
            old.at!,
            now,
            b.proposedDelay,
          ),
      );
    }
    if (old.status === "done") assertValid(equal(old, next));
    if (b.flowAcceptedByLawyer && !a.flowAcceptedByLawyer)
      assertValid(!before && old.status === "accepted" && hasDiscussed(old));
    if (next.slotHold) assertValid(equal(next.slotHold, old.slotHold));
  } else {
    assertValid(u.role === "user");
    if (before && !after) {
      assertValid(
        canCancelBooking(old, now) &&
          next.status === "accepted" &&
          !next.approached &&
          !next.caseFile &&
          !next.payment &&
          next.paidWith === "pending" &&
          !b.flowAcceptedByLawyer,
      );
    } else {
      sameExcept(old, next, [
        "note",
        "screeningQuestion",
        "status",
        "slotHold",
        "messages",
        "video",
        "feedback",
        "scheduleProposal",
        "contactShared",
        "workShared",
        "caseFile",
        ...(!before && after
          ? [
              "at",
              "slot",
              "payment",
              "paidWith",
              "paidAt",
              "meetingMode",
              "selectedDate",
              "approached",
            ]
          : []),
      ]);
      assertValid(
        next.status === old.status ||
          (!before && next.status === "withdrawn" && old.status !== "done"),
      );
      if (!equal(old.feedback, next.feedback))
        assertValid(old.status === "done");
      if (!equal(old.caseFile, next.caseFile)) {
        assertValid(before && verified(s, next.lawyerId));
        const file = next.caseFile;
        if (file)
          assertValid(
            file.id === next.caseId &&
              file.brief?.client &&
              file.brief.employer &&
              file.brief.employment &&
              Array.isArray(file.docs) &&
              file.docs.length > 0 &&
              file.docs.every(
                (d) =>
                  d.id &&
                  d.name &&
                  (!d.enc || (d.enc.fileId && d.enc.size <= 10485760)),
              ),
          );
      }
      if (
        next.scheduleProposal &&
        !equal(next.scheduleProposal, old.scheduleProposal)
      )
        assertValid(before && now < time(old));
      if (!equal(a, b)) {
        sameExcept(a, b, [
          "startedAt",
          "flowAcceptedByUser",
          "delayMinutes",
          "proposedDelay",
        ]);
        if (a.startedAt !== b.startedAt) {
          assertValid(!a.startedAt && inWindow(old, now));
          b.startedAt = now;
        }
        if (a.delayMinutes !== b.delayMinutes)
          assertValid(
            before &&
              b.delayMinutes === a.proposedDelay &&
              now < time(old) &&
              now < time(next),
          );
        if (b.proposedDelay !== undefined)
          assertValid(b.proposedDelay === a.proposedDelay);
      }
      if (
        (!before && after) ||
        (next.slotHold && !equal(old.slotHold, next.slotHold))
      ) {
        const profile =
          lawyers(s).find((l) => l.id === next.lawyerId) ??
          LAWYERS.find((l) => l.id === next.lawyerId);
        const at = next.slotHold?.at ?? next.at!;
        assertValid(
          verified(s, old.lawyerId) &&
            canBookScreening(old) &&
            profile?.videoComfortable !== false &&
            availableTimes(profile!.slots, now).includes(at) &&
            slotIsFree(rows(s), old.id, old.lawyerId, at, now),
        );
        if (after)
          assertValid(
            old.slotHold &&
              old.slotHold.at === next.at &&
              old.slotHold.until > now &&
              !next.slotHold &&
              next.meetingMode === "video" &&
              (next.paidWith === "credit" ||
                next.payment?.amount === old.fee + old.serviceFee),
          );
        else
          assertValid(
            next.slotHold!.until <= now + 601000 && next.slotHold!.until > now,
          );
      }
    }
  }
  return { ...next, client: old.client };
}

function update(s: State, u: User, patch: State) {
  const now = Date.now();
  for (const key of Object.keys(patch)) {
    const value = patch[key];
    if (key === consults) {
      assertValid(u.role !== "admin" && Array.isArray(value));
      const before = rows(s),
        view = rows(visible(s, u)),
        incoming = value as Consult[];
      const ids = new Set(incoming.map((c) => c.id));
      assertValid(
        incoming.filter(
          (c) => !before.some((o) => o.id === c.id) && c.status === "pending",
        ).length <= 3,
      );
      assertValid(
        ids.size === incoming.length && view.every((c) => ids.has(c.id)),
      );
      const next = incoming.map((c) => {
        const previous = view.find((v) => v.id === c.id);
        const old = before.find((v) => v.id === c.id);
        if (old && previous) {
          if (equal(JSON.parse(JSON.stringify(previous)), c)) return old;
          return changeConsult(s, u, old, { ...c, client: old.client }, now);
        }
        assertValid(
          !old &&
            u.role === "user" &&
            c.client?.email === client.email &&
            !c.caseFile &&
            !c.messages.length &&
            c.screeningVersion === 1 &&
            c.applicationMode === "summary_first" &&
            !!c.caseId,
        );
        if (c.status === "withdrawn") {
          assertValid(
            c.payment?.status === "refunded" &&
              before.some(
                (o) =>
                  o.payment?.ref === c.payment?.ref &&
                  isConfirmed(o) &&
                  canCancelBooking(o, now) &&
                  incoming.some((n) => n.id === o.id && !isConfirmed(n)),
              ),
          );
        } else {
          const l =
            lawyers(s).find((l) => l.id === c.lawyerId) ??
            LAWYERS.find((l) => l.id === c.lawyerId);
          assertValid(
            verified(s, c.lawyerId) &&
              c.fee === l?.fee &&
              c.serviceFee === Math.round(c.fee * 10) / 100 &&
              c.status === "pending" &&
              !c.at &&
              !c.video &&
              !c.payment &&
              !c.feedback &&
              !c.completedAt &&
              !c.scheduleProposal &&
              !c.slotHold &&
              !c.approached &&
              c.paidWith === "pending",
          );
        }
        return c;
      });
      const all = [...next, ...before.filter((o) => !ids.has(o.id))];
      for (const c of next) {
        if (isConfirmed(c))
          assertValid(
            slotIsFree(
              all,
              c.id,
              c.lawyerId,
              c.at!,
              now,
              c.video?.delayMinutes,
            ),
          );
        if (c.status === "pending" || c.status === "accepted")
          assertValid(
            !all.some(
              (o) =>
                c.id !== o.id &&
                c.caseId === o.caseId &&
                c.lawyerId === o.lawyerId &&
                (o.status === "pending" || o.status === "accepted"),
            ),
          );
      }
      s[key] = all;
    } else if (key === profiles && u.role !== "user") {
      const all = value as LawyerRec[];
      if (u.role === "lawyer") {
        const own = all.find((l) => l.id === u.lawyerId);
        assertValid(
          equal(
            all.filter((l) => l.id !== u.lawyerId),
            lawyers(s).filter((l) => l.id !== u.lawyerId),
          ),
        );
        assertValid(
          own &&
            (own.status === "pending" ||
              (verified(s, own.id) && own.status === "verified")),
        );
      }
      s[key] = value;
    } else if (
      (u.role === "admin" && adminKeys.includes(key)) ||
      (u.role === "user" && [plan, "mlk-invoices"].includes(key)) ||
      (u.role === "lawyer" && key === "mlk-featured")
    ) {
      s[key] = value;
    } else throw Error("Out of scope");
  }
}

const noCache = { "Cache-Control": "private, no-store" };
const result = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: noCache });
const grants = (s: State) =>
  rows(s)
    .filter((c) => isConfirmed(c) || c.status === "done")
    .flatMap((c) =>
      (c.caseFile?.docs ?? []).flatMap((d) =>
        d.enc ? [{ file: d.enc.fileId, lawyer: c.lawyerId }] : [],
      ),
    );

export async function POST(req: Request) {
  const secret = process.env.MLK_PAIR_SECRET,
    dbPath = process.env.MLK_PAIR_DB;
  if (!secret || secret.length < 32 || !dbPath) return result({}, 404);
  const user = people.find(
    (p) =>
      req.headers.get("authorization") ===
      "Bearer " +
        createHmac("sha256", secret)
          .update(p.lawyerId ?? p.role!)
          .digest("hex"),
  );
  if (!user) return result({}, 401);
  if (Number(req.headers.get("content-length")) > 10485760)
    return result({}, 413);
  const file = req.headers.get("x-mlk-file"),
    upload = req.headers.get("x-mlk-upload") === "1";
  const data = await req.arrayBuffer();
  if (data.byteLength > (file ? 10485760 : 2097152)) return result({}, 413);
  const db = new DatabaseSync(dbPath);
  try {
    db.exec(
      "PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY, rev INTEGER, snapshot TEXT); CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, content BLOB, mime TEXT); BEGIN IMMEDIATE",
    );
    const saved = db.prepare("SELECT * FROM workspace WHERE id=1").get();
    const s: State = JSON.parse(String(saved?.snapshot ?? "{}"));
    let rev = Number(saved?.rev ?? 0);
    if (
      user.role === "user" &&
      (
        s["mlk-accounts"] as { email: string; status: string }[] | undefined
      )?.some((a) => a.email === user.email && a.status === "suspended")
    )
      return result({}, 403);
    if (file) {
      const allowed = grants(s).some(
        (g) =>
          g.file === file &&
          (user.role === "user" ||
            (user.lawyerId === g.lawyer && verified(s, g.lawyer))),
      );
      if (!allowed) return result({}, 403);
      const key = createHmac("sha256", secret)
        .update("attachment:" + file)
        .digest();
      if (upload) {
        assertValid(user.role === "user");
        const iv = randomBytes(12),
          cipher = createCipheriv("aes-256-gcm", key, iv);
        const encrypted = Buffer.concat([
          iv,
          cipher.update(new Uint8Array(data)),
          cipher.final(),
          cipher.getAuthTag(),
        ]);
        db.prepare("INSERT OR IGNORE INTO files VALUES(?,?,?)").run(
          file,
          encrypted,
          req.headers.get("content-type") ?? "application/octet-stream",
        );
        db.exec("COMMIT");
        return result({ ok: true });
      }
      const item = db.prepare("SELECT * FROM files WHERE id=?").get(file);
      if (!item) return result({}, 404);
      const stored = Buffer.from(item.content as Uint8Array);
      const cipher = createDecipheriv(
        "aes-256-gcm",
        key,
        stored.subarray(0, 12),
      );
      cipher.setAuthTag(stored.subarray(-16));
      return new Response(
        new Uint8Array(
          Buffer.concat([
            cipher.update(stored.subarray(12, -16)),
            cipher.final(),
          ]),
        ),
        {
          headers: {
            ...noCache,
            "Content-Type": String(item.mime),
            "Content-Disposition": "attachment",
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }
    const { version, changes } = JSON.parse(Buffer.from(data).toString());
    if (changes) {
      if (version !== rev)
        return result({ rev, user, state: visible(s, user) }, 409);
      update(s, user, changes);
      db.prepare("INSERT OR REPLACE INTO workspace VALUES(1,?,?)").run(
        ++rev,
        JSON.stringify(s),
      );
      const keep = new Set(grants(s).map((g) => g.file));
      for (const f of db.prepare("SELECT id FROM files").all())
        if (!keep.has(String(f.id)))
          db.prepare("DELETE FROM files WHERE id=?").run(f.id);
    }
    db.exec("COMMIT");
    return result({
      rev,
      user,
      state: rev === version ? undefined : visible(s, user),
    });
  } catch {
    return result({ error: "Change rejected. Refresh and retry." }, 422);
  } finally {
    db.close();
  }
}
