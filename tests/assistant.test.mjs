import test from "node:test";
import assert from "node:assert/strict";
import { buildReply } from "../src/lib/assistant.ts";
test("The same question gives different guidance by role", () => {
  for (const term of [
    "dismissal",
    "overtime",
    "leave",
    "wages",
    "deductions",
    "contract",
  ]) {
    const person = buildReply(term);
    const firm = buildReply(term, "employer");
    assert.notEqual(firm.text, person.text);
    assert(firm.sources.length && person.sources.length);
    assert.doesNotMatch(firm.text, /your employer/i);
  }
  assert.match(
    buildReply("Can I terminate an employee during probation?", "employer")
      .text,
    /probation terms/,
  );
  assert.match(
    buildReply("What must an employment contract include?", "employer").text,
    /wages, hours/,
  );
});
test("Deductions, unrelated questions and follow-ups", () => {
  for (const q of ["salary deductions", "potongan gaji", "扣工资"])
    assert.match(buildReply(q).text, /deduction/);
  assert.deepEqual(buildReply("divorce").sources, []);
  assert.deepEqual(buildReply("I have no specific question").sources, []);
  assert.match(
    buildReply("Explain in simpler words", "employer", [
      "terminate employment",
      "What documents should I prepare?",
    ]).text,
    /dated notice/,
  );
});
