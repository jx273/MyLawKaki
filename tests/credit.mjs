import assert from "node:assert/strict";
import { chromium } from "playwright";
(async () => {
  const browser = await chromium.launch({ channel: process.env.MLK_BROWSER || "chromium", headless: true });
  const p = await browser.newPage({
    viewport: { width: 390, height: 830 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(7500);
  const button = (name) =>
    p
      .getByRole("button", { name, exact: typeof name === "string" })
      .filter({ visible: true })
      .first();
  const tap = (name) => button(name).click();
  const sign = async (role) => {
    for (const name of ["Account", "Sign in or create account", role]) await tap(name);
  };
  const out = async () => {
    await tap("Account");
    await tap("Sign out");
  };
  const value = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("mlk-consults")).find((c) => c.id === "credit-check"));
  const credits = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("mlk-plan:aiman@example.com")).credits);
  const open = (label) =>
    p
      .locator("section.card")
      .filter({ has: p.getByRole("heading", { name: "Credit fixture", exact: true }) })
      .getByRole("button", { name: label, exact: true })
      .click();
  try {
    await p.goto(process.env.MLK_URL || "http://127.0.0.1:3100");
    await sign("Demo user");
    await p.evaluate(() => {
      const rows = JSON.parse(localStorage.getItem("mlk-consults"));
      const draft = {
        id: "credit-check",
        caseId: "credit-check",
        caseTitle: "Credit fixture",
        topic: "Credit fixture",
        note: "Credit fixture",
        status: "accepted",
        paidWith: "pending",
        approached: false,
        screeningVersion: 1,
        applicationMode: "summary_first",
        lawyerId: "l1",
        fee: 120,
        serviceFee: 12,
        slot: "Time to be arranged",
        paidAt: Date.now(),
        messages: [
          { from: "me", text: "Can we discuss this?" },
          { from: "lawyer", text: "Yes." },
        ],
        client: { name: "Aiman Hakim", email: "aiman@example.com" },
        video: { lawyerComfortable: true, flowAcceptedByLawyer: true },
      };
      localStorage.setItem("mlk-consults", JSON.stringify([draft, ...rows]));
      localStorage.setItem("mlk-plan:aiman@example.com", JSON.stringify({ plan: "pro", credits: 1 }));
    });
    await p.reload();
    await tap(/My cases/);
    await open("Free chat");
    const dialog = p.getByRole("dialog", { name: "Video appointment" });
    const slot = () => dialog.getByRole("button", { name: /\d:\d\d [ap]m/i }).first();
    await tap(/Book 30-minute video/);
    await slot().click();
    await dialog.getByText("I agree to a 30-minute video appointment at the selected time.").click();
    await tap("Use 1 video credit");
    await p.getByRole("radio", { name: "30m Video" }).waitFor();
    assert.equal(await credits(), 0);
    const first = await value();
    assert(first.approached && first.paidWith === "credit" && !first.payment);
    await tap("Propose a new time");
    await slot().click();
    await tap("Send time proposal");
    const proposal = (await value()).scheduleProposal.at;
    assert.notEqual(first.at, proposal);
    await out();
    await sign("Sample lawyer");
    await tap(/Aiman Hakim.*Credit fixture/);
    await tap("Confirm new time");
    await p.waitForFunction(
      (at) =>
        JSON.parse(localStorage.getItem("mlk-consults")).some((c) => c.id === "credit-check" && c.at === at),
      proposal,
    );
    await tap("+5m");
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("mlk-consults")).some(
        (c) => c.id === "credit-check" && c.video?.proposedDelay === 5,
      ),
    );
    assert.equal(await credits(), 0);
    await out();
    await sign("Demo user");
    await tap(/My cases/);
    await open("Open");
    assert.equal((await value()).video.delayMinutes ?? 0, 0);
    await tap("Accept new start");
    await p.waitForFunction(() => JSON.parse(localStorage.getItem("mlk-consults")).some(c => c.id==="credit-check" && c.video?.delayMinutes===5));
    const revised = new Intl.DateTimeFormat("en-MY", {
      timeZone: "Asia/Kuala_Lumpur",
      hour: "numeric",
      minute: "2-digit",
    }).format(proposal + 5 * 60_000);
    assert((await p.locator("body").innerText()).toLowerCase().includes(revised.toLowerCase()));
    p.once("dialog", (dialog) => {
      assert.match(dialog.message(), /one credit/);
      return dialog.accept();
    });
    await tap("Cancel video booking");
    await p.waitForFunction(
      () => JSON.parse(localStorage.getItem("mlk-plan:aiman@example.com")).credits === 1,
    );
    assert.equal((await value()).at, undefined);
    console.log(
      "Passed plan-credit booking, accepted rescheduling without a second charge, valid delay and restoration of one credit on cancellation.",
    );
  } catch (e) {
    console.error(e);
    console.log((await p.locator("body").innerText()).slice(0, 1700));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
