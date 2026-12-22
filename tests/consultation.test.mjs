import test from "node:test";
import assert from "node:assert/strict";
import {
  availableTimes,
  canBookScreening,
  canCancelBooking,
  holdSlot,
  isConfirmed,
  roomStartsAt,
  SESSION_MS,
  slotIsFree,
} from "../src/lib/appointments.ts";
import { maskForRecipient } from "../src/lib/pii.ts";

const now = Date.parse("2026-12-18T23:58:00+08:00");
const at = Date.parse("2026-12-19T10:00:00+08:00");
const client = { name: "Li", email: "li@example.test" };
const chat = {
  id: "a",
  caseId: "case",
  client,
  lawyerId: "first",
  applicationMode: "summary_first",
  screeningVersion: 1,
  status: "accepted",
  approached: false,
  paidWith: "pending",
  messages: [
    { from: "me", text: "Can we talk?" },
    { from: "lawyer", text: "Yes." },
  ],
  video: { lawyerComfortable: true, flowAcceptedByLawyer: true },
};
const booked = { ...chat, approached: true, at, meetingMode: "video", paidWith: "credit" };
const second = { ...chat, id: "b", lawyerId: "other" };
const canReserve = (other, time, minutes = 0, request = second) =>
  slotIsFree([other, request], request.id, request.lawyerId, time, now, minutes);

test("Separate conversations can both receive offers. Neither offer is a booking", () => {
  for (const c of [chat, second]) {
    assert(canBookScreening(c));
    assert(!isConfirmed(c));
    assert(!canBookScreening({ ...c, messages: [] }));
    assert(!canBookScreening({ ...c, messages: [c.messages[0]] }));
    assert(!canBookScreening({ ...c, video: { lawyerComfortable: true } }));
    assert(!canBookScreening({ ...c, video: { flowAcceptedByLawyer: false } }));
    assert(!canBookScreening({ ...c, status: "withdrawn" }));
  }
});
test("A client may book different lawyers at adjacent but never overlapping times", () => {
  assert(!canReserve(booked, at));
  assert(!canReserve(booked, at + SESSION_MS - 1));
  assert(canReserve(booked, at + SESSION_MS));
  assert(canReserve(booked, at - SESSION_MS));
  assert(
    !canReserve(booked, at, 0, { ...second, caseId: "different", client: { email: " LI@example.test " } }),
  );
  assert(canReserve({ ...booked, status: "withdrawn" }, at));
});
test("Another client can book a different lawyer at the same time", () => {
  const unrelated = { ...second, client: { email: "other@example.test" } };
  assert(canReserve(booked, at, 0, unrelated));
  assert(!canReserve(booked, at, 0, { ...unrelated, lawyerId: "first" }));
});
test("Unexpired checkout holds block both participants and expire at the boundary", () => {
  assert(!canReserve({ ...chat, slotHold: holdSlot(at, now) }, at));
  assert(canReserve({ ...chat, slotHold: { at, until: now } }, at));
  assert(slotIsFree([booked], booked.id, booked.lawyerId, at, now));
});
test("A delayed room cannot collide with the client's next session", () => {
  const delayed = { ...booked, video: { delayMinutes: 5 } };
  assert.equal(roomStartsAt(delayed), at + 300000);
  assert(!canReserve(delayed, at + SESSION_MS));
  assert(canReserve(delayed, at + SESSION_MS + 300000));
  assert(!canReserve(booked, at - SESSION_MS, 5));
});
test("A missing participant qualifies for a refund after the window", () => {
  assert(canCancelBooking(booked, at - 1));
  assert(!canCancelBooking(booked, at));
  assert(canCancelBooking(booked, at + SESSION_MS));
  assert(canCancelBooking({ ...booked, video: { startedAt: at } }, at + SESSION_MS));
  assert(canCancelBooking({ ...booked, video: { lawyerJoinedAt: at } }, at + SESSION_MS));
  assert(!canCancelBooking({ ...booked, video: { startedAt: at, lawyerJoinedAt: at + 500 } }, at + SESSION_MS));
});
test("MYT midnight, duplicate slot labels and impossible dates", () => {
  assert.deepEqual(
    availableTimes(
      [
        "Today 10:00 AM",
        "Tomorrow 10:00 AM",
        "Sat 10:00 AM",
        "2026-12-19T10:00+08:00",
        "2027-02-31T10:00+08:00",
        "Tomorrow 13:74 AM",
      ],
      now,
    ),
    [at],
  );
});
test("Short names, emails and literal company names are masked without corrupting ordinary words", () => {
  const brief = { client: { name: "李明" }, employer: { name: "A+B (KL)" }, employment: { position: "HR" } };
  const masked = maskForRecipient(
    "李明说 Li likes annual leave. A+B (KL) HR li@sample.test",
    client,
    brief,
    true,
    true,
  );
  assert.equal(masked, "[Hidden]说 [Hidden] likes annual leave. [Hidden] [Hidden] [EMAIL_001]");
  assert.equal(maskForRecipient("李明 Li HR", client, brief, false, true), "李明 Li [Hidden]");
});
