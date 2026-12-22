import assert from "node:assert/strict";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
const dir = mkdtempSync(join(tmpdir(), "paired-test-"));
const port = process.env.MLK_TEST_PORT || "35992",
  base = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["scripts/shared.mjs"], {
  env: { ...process.env, MLK_DATA_DIR: dir, PORT: port },
  stdio: ["ignore", "ignore", "inherit"],
});
const token = (role) =>
  createHmac("sha256", readFileSync(join(dir, "secret")))
    .update(role)
    .digest("hex");
const browser = await chromium.launch({
  channel: process.env.MLK_BROWSER || "chromium",
});
const pages = [];
const errors = [];
async function profile(role, phone = false) {
  const p = await browser.newPage({
    viewport: phone
      ? { width: 390, height: 834 }
      : { width: 1440, height: 900 },
    isMobile: phone,
    hasTouch: phone,
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(7500);
  pages.push(p);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400 && r.url().includes("api/demo"))
      errors.push([role, r.status()]);
  });
  await p.goto(base + "/#pair=" + token(role));
  return p;
}
const api = async (role, body = {}, headers = {}) =>
  fetch(base + "/api/demo", {
    method: "POST",
    headers: { Authorization: "Bearer " + token(role), ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const snapshot = async (role) => (await (await api(role)).json()).state;
const tap = (p, name) =>
  p
    .getByRole("button", { name, exact: typeof name === "string" })
    .filter({ visible: true })
    .first()
    .click();
try {
  for (let i = 0; i < 40; i++) {
    if (server.exitCode !== null) throw Error("Server failed");
    if (
      await fetch(base)
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await wait(250);
  }
  assert.equal((await api("wrong")).status, 401);
  const p = await profile("user", true),
    l = await profile("l1"),
    admin = await profile("admin");
  await tap(p, "Lawyers");
  await tap(p, "Apply multiple");
  await tap(p, "Select Nurul Aisyah Rahman");
  await tap(p, "Select Priya Nair");
  await tap(p, "Review summary");
  await p
    .getByRole("textbox", { name: "Short summary" })
    .fill("Synthetic wage enquiry with two recipients.");
  await p
    .getByText("I have reviewed what will be shared.", { exact: true })
    .click();
  await tap(p, "Send summary to 2 lawyers");
  await tap(l, /Anonymous Client.*Workplace disputes/);
  await tap(l, "Available to talk");
  await tap(p, /My cases/);
  await tap(p, "Free chat");
  await p
    .getByRole("textbox", { name: "Message your lawyer" })
    .fill("Private message for the first lawyer");
  await tap(p, "Send");
  await l.getByText("Private message for the first lawyer").first().waitFor();
  assert(!JSON.stringify(await snapshot("l3")).includes("Private message"));
  assert(
    !JSON.stringify(await snapshot("l1")).includes("client@paired.example"),
  );
  assert(!JSON.stringify(await snapshot("admin")).includes("Synthetic wage"));
  await l
    .locator("form input:visible")
    .last()
    .fill("We can discuss the records");
  await tap(l, "Send");
  await tap(l, "Offer paid video consultation");
  await tap(p, /Book 30-minute video/);
  const modal = p.getByRole("dialog", { name: "Video appointment" });
  await modal
    .getByRole("button", { name: /\d:\d\d [ap]m/i })
    .last()
    .click();
  await modal.getByRole("checkbox", { name: /I agree to a 30-minute/ }).check();
  for (const name of [
    /Continue to sandbox payment/,
    "Online banking (FPX)",
    /^Pay RM/,
    "Log in and approve",
    "Done",
  ])
    await tap(p, name);
  await tap(admin, "Payments");
  await admin
    .getByText(/Consultation with Nurul/)
    .first()
    .waitFor();
  await tap(l, "+5m");
  await tap(p, "Keep current time");
  await l.getByText("Awaiting client approval").waitFor({ state: "hidden" });
  await tap(l, "+10m");
  await tap(p, "Accept new start");
  await l.getByText("Awaiting client approval").waitFor({ state: "hidden" });
  const read = async () =>
    (await snapshot("user"))["mlk-consults"].find(
      (x) => x.lawyerId === "l1" && x.status !== "withdrawn",
    );
  assert.equal((await read()).video.delayMinutes, 10);
  const view = await (await api("user")).json();
  const cases = view.state["mlk-consults"];
  cases.find((x) => x.lawyerId === "l1").caseFile = {
    id: cases[0].caseId,
    brief: {
      client: { name: "Anonymous Client", location: "" },
      employer: { name: "" },
      employment: {},
      issue: {},
      timeline: [],
      openQuestions: [],
    },
    links: [],
    docs: [
      {
        id: "file",
        name: "Synthetic file",
        kind: "other",
        enc: { fileId: "demo-doc", size: 13, mime: "text/plain" },
      },
    ],
  };
  const patch = { version: view.rev, changes: { "mlk-consults": cases } };
  assert.equal((await api("user", patch)).status, 200);
  assert.equal((await api("user", patch)).status, 409);
  const h = { "X-MLK-File": "demo-doc" };
  assert.equal(
    (await api("user", "test document", { ...h, "X-MLK-Upload": "1" })).status,
    200,
  );
  assert.equal(await (await api("l1", "", h)).text(), "test document");
  for (const role of ["l3", "admin"])
    assert.equal((await api(role, "", h)).status, 403);
  await wait(1700);
  p.once("dialog", (d) => d.accept());
  await tap(p, "Cancel video booking");
  await l.getByText("Join demo room").waitFor({ state: "hidden" });
  assert.equal((await api("l1", "", h)).status, 403);
  assert.equal((await read()).approached, false);
  assert.deepEqual(errors, []);
  console.log(
    "Paired demo passed: isolated mobile client, desktop lawyer and admin, private replies, booking, delay decisions, stale write, file grants and cancellation.",
  );
} catch (e) {
  console.error(e, errors);
  for (const p of pages)
    console.error((await p.locator("body").innerText()).slice(0, 450));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.kill();
  rmSync(dir, { recursive: true, force: true });
}
