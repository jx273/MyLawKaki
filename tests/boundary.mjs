import assert from "node:assert/strict";
import { chromium } from "playwright";
(async () => {
  const browser = await chromium.launch({ channel: process.env.MLK_BROWSER || "chromium", headless: true });
  const p = await browser.newPage({
    viewport: { width: 390, height: 820 },
    reducedMotion: "reduce",
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(7000);
  const btn = (name) =>
    p
      .getByRole("button", { name, exact: typeof name === "string" })
      .filter({ visible: true })
      .first();
  const tap = (name) => btn(name).click();
  const sign = async (role) => {
    for (const name of ["Account", "Sign in or create account", role]) await tap(name);
  };
  const signOut = async () => {
    await tap("Account");
    await tap("Sign out");
  };
  const value = async (id) =>
    p.evaluate((id) => JSON.parse(localStorage.getItem("mlk-consults")).find((c) => c.id === id), id);
  try {
    await p.goto(process.env.MLK_URL || "http://127.0.0.1:3100");
    await sign("Demo user");
    const now = Date.now();
    const start = now + 90 * 60_000;
    const next = start + 30 * 60_000;
    await p.evaluate(
      ({ start, next }) => {
        const sample = JSON.parse(localStorage.getItem("mlk-consults")).find(
          (c) =>
            c.lawyerId === "l1" &&
            c.client?.email === "aiman@example.com" &&
            c.status === "accepted" &&
            c.payment?.status === "paid",
        );
        if (!sample) throw Error("Missing funded sample fixture");
        const booking = (id, title, at, anonymous, client = sample.client) => ({
          ...sample,
          id,
          caseId: id,
          caseTitle: title,
          topic: title,
          note: title,
          at,
          anonymous,
          client,
          messages: [],
          caseFile: undefined,
          payment: { ...sample.payment, ref: id },
          video: { lawyerComfortable: true },
          meetingMode: "video",
          applicationMode: "summary_first",
          screeningVersion: 1,
          approached: true,
          slot: "Fixture time",
        });
        const screening = {
          ...booking("check-mask", "Clarification fixture", undefined, true),
          status: "pending",
          paidWith: "pending",
          payment: undefined,
          approached: false,
          screeningQuestion: "Who is asking?",
        };
        localStorage.setItem(
          "mlk-consults",
          JSON.stringify([
            booking("appointment-first", "First boundary appointment", start, false),
            booking("appointment-next", "Next boundary appointment", next, true, {
              name: "Other Client",
              email: "other@example.test",
            }),
            screening,
          ]),
        );
      },
      { start, next },
    );
    await p.reload();
    await tap(/My cases/);
    const caseButton = (title, label = "Open") =>
      p
        .locator("section.card")
        .filter({ has: p.getByRole("heading", { name: title, exact: true }) })
        .getByRole("button", { name: label, exact: true })
        .first();
    await caseButton("Clarification fixture").click();
    await p
      .getByRole("textbox", { name: "Add clarification" })
      .fill("My name is AIMAN HAKIM and email is check@example.test.");
    await tap("Send");
    const note = (await value("check-mask")).note;
    assert(!note.includes("AIMAN HAKIM") && !note.includes("check@example.test"));
    await signOut();
    await sign("Sample lawyer");
    await tap(/Aiman Hakim.*First boundary appointment/);
    await tap("+5m");
    await p.getByText("The delay overlaps another reservation.", { exact: true }).waitFor();
    assert.equal((await value("appointment-first")).video.delayMinutes, undefined);
    await tap("Mark consultation as completed");
    await p
      .getByText("Complete the consultation after the appointment window ends.", { exact: true })
      .waitFor();
    assert.equal((await value("appointment-first")).status, "accepted");
    await p.clock.setFixedTime(new Date(start + 31 * 60_000));
    await tap("Mark consultation as completed");
    await p
      .getByText("The demo room was not opened. The client can refund the booking.", { exact: true })
      .waitFor();
    await signOut();
    await sign("Demo user");
    await tap(/My cases/);
    await caseButton("First boundary appointment").click();
    p.once("dialog", (dialog) => dialog.accept());
    await tap("Refund unopened demo session");
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("mlk-consults")).some(
        (c) => c.payment?.ref === "appointment-first" && c.payment?.status === "refunded",
      ),
    );
    const active = await value("appointment-first");
    assert.equal(active.status, "accepted");
    assert(!active.caseFile && !active.payment && !active.at);
    const joinedAt = start + 90 * 60_000;
    await p.evaluate(
      ({ joinedAt }) => {
        const records = JSON.parse(localStorage.getItem("mlk-consults"));
        const expired = records.find((c) => c.payment?.ref === "appointment-first");
        const active = {
          ...expired,
          id: "appointment-opened",
          caseId: "appointment-opened",
          caseTitle: "Opened boundary appointment",
          topic: "Opened boundary appointment",
          status: "accepted",
          approached: true,
          at: joinedAt,
          meetingMode: "video",
          payment: { ...expired.payment, status: "paid", ref: "appointment-opened" },
          video: { lawyerComfortable: true },
          note: "Opened boundary appointment",
        };
        localStorage.setItem("mlk-consults", JSON.stringify([active, ...records]));
      },
      { joinedAt },
    );
    await p.clock.setFixedTime(new Date(joinedAt + 60_000));
    await p.reload();
    await tap(/My cases/);
    await caseButton("Opened boundary appointment").click();
    await p.getByRole("radio", { name: "30m Video" }).click();
    await tap("Start 30-min Video Call");
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("mlk-consults")).some(
        (c) => c.id === "appointment-opened" && c.video?.startedAt,
      ),
    );
    assert.equal((await value("appointment-opened")).video.startedAt, joinedAt + 60_000);

    await signOut();
    await sign("Sample lawyer");
    await tap(/Aiman Hakim.*Opened boundary appointment/);
    await tap("Join demo room");
    await p.waitForFunction(() => JSON.parse(localStorage.getItem("mlk-consults")).some(c => c.id==="appointment-opened" && c.video?.lawyerJoinedAt));
    assert.equal((await value("appointment-opened")).video.lawyerJoinedAt, joinedAt + 60_000);
    await p.clock.setFixedTime(new Date(joinedAt + 31 * 60_000));
    await tap("Mark consultation as completed");
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("mlk-consults")).some(
        (c) => c.id === "appointment-opened" && c.status === "done",
      ),
    );
    await signOut();
    await sign("Demo user");
    await tap(/My cases/);
    await caseButton("Opened boundary appointment", "View / Rate").click();
    await tap("View appointment record");
    await p
      .getByRole("dialog")
      .getByText(/Demo room opened/)
      .waitFor();
    await tap("Close");
    await tap("Feedback");
    await p.getByRole("dialog").getByText("Your feedback is shared privately with this lawyer.").waitFor();
    await tap("Cancel");
    const completed = (await value("appointment-opened")).completedAt;
    await p.clock.setFixedTime(new Date(completed + 48 * 60 * 60_000 - 1));
    await signOut();
    await sign("Sample lawyer");
    await tap(/Aiman Hakim.*Opened boundary appointment/);
    await p.getByText(/Settlement pending/).waitFor();
    await p.clock.setFixedTime(new Date(completed + 48 * 60 * 60_000));
    await tap("Consultations");
    await tap(/Aiman Hakim.*Opened boundary appointment/);
    await p.getByText(/Settlement eligible/).waitFor();
    console.log(
      "Passed room opening, clock-based completion, history, feedback readiness and the exact 48-hour settlement boundary.",
    );
    console.log(
      "Passed fixture checks for case-insensitive clarification masking, delay collision, early completion, unopened completion and refund to free chat.",
    );
  } catch (e) {
    console.error(e);
    console.log((await p.locator("body").innerText()).slice(0, 2400));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
