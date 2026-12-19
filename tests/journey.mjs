import assert from "node:assert/strict";
import { chromium } from "playwright";
(async () => {
  const browser = await chromium.launch({ channel: process.env.MLK_BROWSER || "chromium", headless: true });
  const p = await browser.newPage({
    viewport: { width: 375, height: process.env.MLK_TALL ? 840 : 667 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const shot = async (name) => {
    if (!process.env.MLK_SHOTS) return;
    await p.waitForTimeout(450);
    await p.screenshot({ path: process.env.MLK_SHOTS + "/" + name + ".png", animations: "disabled" });
  };
  const fail = [];
  p.on("pageerror", (error) => fail.push(error.message));
  p.setDefaultTimeout(6000);
  try {
    const btn = (name) =>
      p
        .getByRole("button", { name, exact: typeof name === "string" })
        .filter({ visible: true })
        .first();
    const click = (name) => btn(name).click();
    const state = () =>
      p.evaluate(() =>
        JSON.parse(localStorage.getItem("mlk-consults") ?? "[]").filter((c) => c.screeningVersion === 1),
      );
    const switchTo = async (role) => {
      if (await btn("More").count()) {
        await click("More");
        await click(/^Sign out/);
      } else if (await btn("Sign out").count()) await click("Sign out");
      else {
        await click("Account");
        await click("Sign out");
      }
      await click("Account");
      await click("Sign in or create account");
      await click(role);
    };
    await p.goto(process.env.MLK_URL || "http://127.0.0.1:3100");
    await click("Account");
    await click("Sign in or create account");
    await click("Demo user");
    await click("Lawyers");
    const row = btn(/.*(?:Rahman & Partners|Faizal Hamzah Advocates|Tan Ming Chambers|JH Lim & Co)/);
    const box = await row.boundingBox();
    console.log("Small-screen lawyer card available at", Math.round(box.y), "px");
    assert(box.y < 580);
    await shot("15a");
    await click("Apply multiple");
    await click("Select Nurul Aisyah Rahman");
    await click("Select Priya Nair");
    await click("Review summary");
    const casePicker = p.getByRole("combobox", { name: "Case", exact: true });
    await casePicker.selectOption({ index: 1 });
    const summary = p.getByRole("textbox", { name: "Short summary" });
    await summary.fill("Details for the first case only");
    await p.getByRole("checkbox", { name: "Hide my identity during screening" }).uncheck();
    await p.getByRole("checkbox", { name: "Hide employer and work details" }).uncheck();
    await p.getByRole("checkbox", { name: "I have reviewed what will be shared." }).check();
    await casePicker.selectOption("");
    assert.equal(await summary.inputValue(), "");
    assert(await p.getByRole("checkbox", { name: "Hide my identity during screening" }).isChecked());
    assert(await p.getByRole("checkbox", { name: "Hide employer and work details" }).isChecked());
    assert(!(await p.getByRole("checkbox", { name: "I have reviewed what will be shared." }).isChecked()));
    console.log("Changing cases clears the draft, restores both privacy defaults and requires a new review");
    await p
      .getByRole("textbox", { name: "Short summary" })
      .fill("I have an unpaid salary question. Email sample-test@example.test.");
    await p.getByText("I have reviewed what will be shared.", { exact: true }).click();
    await p.getByText("What the lawyers will see").scrollIntoViewIfNeeded();
    await shot("15b");
    await click("Send summary to 2 lawyers");
    await p.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem("mlk-consults")).filter((c) => c.screeningVersion === 1).length === 2,
    );
    let rows = await state();
    assert(
      rows.every(
        (c) =>
          !c.caseFile && !c.at && !c.payment && c.anonymous && !c.note.includes("sample-test@example.test"),
      ),
    );
    assert.equal(rows[0].caseId, rows[1].caseId);
    console.log("Batch screening has no uploaded files, original email, payment or reserved slot");
    await switchTo("Sample lawyer");

    const anon = p
      .getByRole("button", { name: /Anonymous Client.*Workplace disputes/ })
      .filter({ visible: true })
      .first();
    await anon.click();
    assert.equal(await btn("Mark consultation as completed").count(), 0);
    await p.getByPlaceholder("Request clarification").fill("Which month?");
    await click("Send");
    assert.equal((await state()).find((c) => c.lawyerId === "l1").screeningQuestion, "Which month?");
    await click("Available to talk");
    assert.equal(await btn("Mark consultation as completed").count(), 0);
    await switchTo("Demo user");
    await click(/My cases/);
    await p.getByRole("heading", { name: "My cases", exact: true }).waitFor();
    await shot("16a");
    const caseCard = p
      .locator("section")
      .filter({ has: p.getByRole("heading", { name: "Workplace disputes", exact: true }) })
      .last();
    await caseCard.getByRole("button", { name: "Free chat", exact: true }).click();
    await p
      .getByRole("textbox", { name: "Message your lawyer" })
      .fill("It concerns last month. Are you available next week?");
    await click("Send");
    rows = await state();
    assert.equal(rows.find((c) => c.lawyerId === "l1").messages.at(-1).from, "me");
    assert.equal(rows.find((c) => c.lawyerId === "l1").payment, undefined);
    assert.equal(await btn("Start 30-min Video Call").count(), 0);
    console.log("Free chat sends a message without payment and video remains locked");
    assert.equal(await btn(/Book 30-minute video/).count(), 0);
    await switchTo("Sample lawyer");
    await anon.click();
    assert.equal(await btn("Offer paid video consultation").count(), 0);
    await p.locator("form input:visible").last().fill("We can discuss next steps by video.");
    await click("Send");
    const offerState = (enabled) =>
      p.waitForFunction(
        (enabled) =>
          JSON.parse(localStorage.getItem("mlk-consults")).some(
            (c) =>
              c.screeningVersion === 1 && c.lawyerId === "l1" && c.video?.flowAcceptedByLawyer === enabled,
          ),
        enabled,
      );
    await click("Free chat only");
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("mlk-consults")).some(
        (c) => c.screeningVersion === 1 && c.video?.lawyerComfortable === false,
      ),
    );
    assert.equal((await state()).find((c) => c.lawyerId === "l1").video.flowAcceptedByLawyer, false);
    await click("Offer paid video consultation");
    await offerState(true);
    assert.equal((await state()).find((c) => c.lawyerId === "l1").video.flowAcceptedByLawyer, true);
    await click("Withdraw video offer");
    await offerState(false);
    assert.equal((await state()).find((c) => c.lawyerId === "l1").video.flowAcceptedByLawyer, false);
    await click("Offer paid video consultation");
    await offerState(true);
    await switchTo("Demo user");
    await click(/My cases/);
    await caseCard.getByRole("button", { name: "Free chat", exact: true }).click();
    await btn(/Book 30-minute video/).scrollIntoViewIfNeeded();
    await p.getByText("Free chat is open",{exact:true}).scrollIntoViewIfNeeded();
    await shot("15c");
    await click(/Book 30-minute video/);
    const modal = p.getByRole("dialog", { name: "Video appointment" });
    const choices = modal.getByRole("button", { name: /\d:\d\d [ap]m/i });
    await choices.first().click();
    const consent = modal.getByRole("checkbox", { name: /I agree to a 30-minute/ });
    await consent.check();
    await modal.getByRole("checkbox", { name: /Withdraw my other/ }).check();
    await choices.nth(1).click();
    assert(!(await consent.isChecked()));
    assert(!(await modal.getByRole("checkbox", { name: /Withdraw my other/ }).isChecked()));
    assert(await btn(/Continue to sandbox payment/).isDisabled());
    assert(await modal.getByText(/Service fee/).count());
    await shot("booking-review");
    console.log("Only the reviewed slot can proceed to payment");
    await modal.getByText("I agree to a 30-minute video appointment at the selected time.").click();
    await click(/Continue to sandbox payment/);
    await btn("Close payment").waitFor();
    await shot("19a");
    let record = (await state()).find((c) => c.lawyerId === "l1");
    assert(record.slotHold && !record.payment);
    await click("Close payment");
    assert.equal((await state()).find((c) => c.lawyerId === "l1").slotHold, undefined);
    await click(/Continue to sandbox payment/);
    // A second tab can withdraw the lawyer's offer during checkout.
    const setOffer = async (enabled) =>
      p.evaluate((enabled) => {
        const rows = JSON.parse(localStorage.getItem("mlk-consults"));
        const row = rows.find((c) => c.screeningVersion === 1 && c.lawyerId === "l1");
        row.video.flowAcceptedByLawyer = enabled;
        row.video.lawyerComfortable = enabled;
        delete row.slotHold;
        localStorage.setItem("mlk-consults", JSON.stringify(rows));
        window.dispatchEvent(new StorageEvent("storage", { key: "mlk-consults" }));
      }, enabled);
    await btn("Close payment").waitFor();
    await setOffer(false);
    await p.getByText("Booking is unavailable. No payment was taken.").waitFor();
    await click("Close");
    assert.equal((await state()).find((c) => c.lawyerId === "l1").payment, undefined);
    assert.equal(await btn(/Book 30-minute video/).count(), 0);
    assert(await p.getByRole("textbox", { name: "Message your lawyer" }).isEnabled());
    console.log("Offer withdrawn during checkout leaves free chat open with no charge");
    await setOffer(true);
    await click(/Book 30-minute video/);
    await choices.nth(1).click();
    await consent.check();
    await click(/Continue to sandbox payment/);
    await click("Online banking (FPX)");
    await click(/^Pay RM/);
    await click("Log in and approve");
    await p.getByText("Payment successful", { exact: true }).waitFor();
    await shot("19b");
    record = (await state()).find((c) => c.lawyerId === "l1");
    assert(record.at && record.payment?.status === "paid" && !record.slotHold);
    await click("Done");
    p.once("dialog", (dialog) => dialog.dismiss());
    await click("Share my name with this lawyer");
    assert.equal((await state()).find((c) => c.lawyerId === "l1").anonymous, true);
    await click("Share selected originals");
    const files = p.getByRole("dialog", { name: "Shared documents" });
    await files.getByRole("checkbox").first().check();
    await files.getByText("I agree to share these originals with this lawyer.").click();
    await files.getByRole("checkbox").first().uncheck();
    assert(await btn("Confirm file sharing").isDisabled());
    await files.getByRole("checkbox").first().check();
    await files.getByText("I agree to share these originals with this lawyer.").click();
    await shot("18b");
    await click("Confirm file sharing");
    rows = await state();
    assert.equal(rows.find((c) => c.lawyerId === "l1").caseFile.docs.length, 1);
    assert.equal(rows.find((c) => c.lawyerId === "l3").caseFile, undefined);
    console.log(
      "Checkout hold releases on close; payment confirms before receipt; exactly one original goes to the booked lawyer",
    );
    await files.getByRole("button", { name: "Back", exact: true }).click();
    p.once("dialog", (dialog) => dialog.accept());
    await click("Cancel video booking");
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("mlk-consults")).some(
        (c) => c.screeningVersion === 1 && c.status === "withdrawn" && c.payment?.status === "refunded",
      ),
    );
    rows = await state();
    const thread = rows.find((c) => c.lawyerId === "l1" && c.status === "accepted");
    assert(!thread.payment && !thread.at && !thread.caseFile && thread.messages.length > 0);
    console.log(
      "Cancellation refunds the sandbox booking, retains the free thread and removes the original-file access",
    );
    await click("Ask AI");
    const input = p.locator("textarea:visible").first();
    await input.fill("My salary is unpaid. Email audit-person@example.test.");
    await click("Send");
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem("mlk-chats:aiman@example.com") ?? "[]").some((c) =>
        c.messages.some((m) => m.text.includes("[EMAIL_001]")),
      ),
    );
    assert(
      !(await p.evaluate(() =>
        localStorage.getItem("mlk-chats:aiman@example.com").includes("audit-person@example.test"),
      )),
    );
    await shot("13b");
    await click("Account");
    await click("Sign out");
    await click("Account");
    await click("Sign in or create account");
    await p.getByPlaceholder("Email", { exact: true }).fill("separate-test@example.test");
    await p.getByPlaceholder("Password (6+ characters)").fill("test1234");
    await click("Sign in");
    await click(/My cases/);
    await p.getByText("No cases or consultations yet", { exact: true }).waitFor();
    console.log("Saved AI history is masked; a second account does not see the first account’s cases");
    assert.deepEqual(fail, []);
  } catch (error) {
    console.error(error);
    console.log((await p.locator("body").innerText()).slice(0, 3000));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
