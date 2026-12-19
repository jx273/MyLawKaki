import { buildCase, DISMISSAL_CHAT, DISMISSAL_DOCS, SAMPLE_CHAT, SAMPLE_DOCS, type CaseFile } from "./case";
import { EA, IRA20 } from "./assistant";
import { LAWYERS } from "./lawyers";
import type { Consult, LawyerMsg, SavedChat } from "./store";
import type { Notif } from "./notify";
import type { LawyerRec } from "./directory";
import type { ChatMessage } from "./types";
import type { Review } from "./lawyerData";

/**
 * Demo data so that no screen is empty when the prototype is tested. Written once to the browser.
 * "Reset demo data" in Account writes it again. "Erase my data" turns it off.
 */
export const SEED_FLAG = "mlk-seeded";
export const DEMO_EMAIL = "aiman@example.com";
const DAY = 864e5;

const ml = (name: string) => `${name.toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, ".")}@example.com`;
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const slot = (t: number) => { const d = new Date(t); return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}, ${[7, 10, 3, 8][d.getDate() % 4]}:30 ${d.getDate() % 4 === 1 ? "AM" : "PM"}`; };

type Spec = {
  who: string;
  lawyer: string;
  daysAgo: number;
  status: NonNullable<Consult["status"]>;
  topic: string;
  note: string;
  kase?: "wages" | "dismissal";
  caseId?: string;
  caseTitle?: string;
  chat?: [LawyerMsg["from"], string][];
  credit?: boolean;
  anonymous?: boolean;
  hideWorkDetails?: boolean;
  applicationMode?: "summary_first" | "direct";
  approached?: boolean;
  meetingMode?: "video" | "in_person";
  locationNote?: string;
  lawyerComfortable?: boolean;
  delayMinutes?: number;
};

const SPECS: Spec[] = [
  // Nurul (l1): the sample lawyer
  { who: "Siti Hajar", lawyer: "l1", daysAgo: 53, status: "done", topic: "Dismissal", note: "Dismissed after 4 years, no notice.", kase: "dismissal", chat: [["lawyer", "Hello Siti, I have read your file. Do you have the termination letter?"], ["me", "Yes, I uploaded it."], ["lawyer", "Good. Let's file a representation this week."]] },
  { who: "Raj Kumar", lawyer: "l1", daysAgo: 47, status: "done", topic: "Workplace disputes", note: "Manager keeps changing my duties." },
  { who: "Aina Zulkifli", lawyer: "l1", daysAgo: 40, status: "done", topic: "Unpaid wages", note: "Two months salary unpaid.", kase: "wages" },
  { who: "Kevin Ong", lawyer: "l1", daysAgo: 33, status: "done", topic: "Dismissal", note: "Told to resign or be terminated.", kase: "dismissal" },
  { who: "Farah Aziz", lawyer: "l1", daysAgo: 31, status: "done", topic: "Workplace disputes", note: "Harassment complaint was ignored." },
  { who: "Hafiz Omar", lawyer: "l1", daysAgo: 24, status: "done", topic: "Dismissal", note: "Probation ended early.", kase: "dismissal" },
  { who: "Tan Mei Ling", lawyer: "l1", daysAgo: 20, status: "done", topic: "Unpaid wages", note: "Commission not paid.", kase: "wages" },
  { who: "Nadia Roslan", lawyer: "l1", daysAgo: 16, status: "done", topic: "Workplace disputes", note: "Transferred without agreement." },
  { who: "Lim Wei Jie", lawyer: "l1", daysAgo: 10, status: "done", topic: "Dismissal", note: "Retrenchment package seems low.", kase: "dismissal" },
  { who: "Siti Hajar", lawyer: "l1", daysAgo: 6, status: "done", topic: "Unpaid wages", note: "Follow up on final pay.", kase: "wages" },
  { who: "Aiman Hakim", lawyer: "l1", daysAgo: 1, status: "accepted", topic: "Unpaid wages", note: "August salary unpaid and a promise of RM 3,500.", kase: "wages", caseId: "case-wages-demo", caseTitle: "August salary unpaid, and a verbal promise of a higher salary", approached: true, meetingMode: "video", lawyerComfortable: true, chat: [["lawyer", "Hello Aiman, I have accepted your request and read your case file. How can I help?"], ["me", "Thank you. The manager keeps saying the salary will come soon."], ["lawyer", "Understood. Keep every message. The first step is a formal letter of demand, which I can draft for you."], ["me", "Please do. How long will the process take?"]] },
  { who: "Rosli Ahmad", lawyer: "l1", daysAgo: 0, status: "accepted", topic: "Dismissal", note: "Terminated two weeks ago, asking about the deadline.", kase: "dismissal", approached: true, chat: [["lawyer", "Hello Rosli, I have read your case file. The 60-day time limit is the first thing we should check."]] },
  { who: "Grace Lee", lawyer: "l1", daysAgo: 0, status: "pending", topic: "Dismissal", note: "Dismissed yesterday. Need urgent help.", kase: "dismissal", anonymous: true, hideWorkDetails: true, applicationMode: "summary_first", approached: false },
  { who: "Zul Fikri", lawyer: "l1", daysAgo: 0, status: "pending", topic: "Unpaid wages", note: "Employer says they cannot pay overtime.", kase: "wages", applicationMode: "summary_first", approached: false },
  // Aiman's additional cases & multi-lawyer screening examples
  { who: "Aiman Hakim", lawyer: "l2", daysAgo: 22, status: "done", topic: "Unpaid wages", note: "Earlier consultation about overtime pay.", kase: "wages", caseId: "case-wages-demo", caseTitle: "August salary unpaid, and a verbal promise of a higher salary", approached: true, meetingMode: "in_person", locationNote: "PJ Sentral / Tan Wei Ming Chambers", chat: [["lawyer", "Hello Aiman, thanks for booking. Please tell me about your overtime hours."], ["me", "About 20 hours a month, never paid."], ["lawyer", "Keep a log with dates. I will explain how the rate is calculated."]] },
  { who: "Aiman Hakim", lawyer: "l5", daysAgo: 0, status: "accepted", topic: "Dismissal", note: "Sent dismissal summary anonymously for review.", kase: "dismissal", caseId: "case-dismissal-demo", caseTitle: "Dismissed without notice, with two different reasons given", anonymous: true, hideWorkDetails: true, applicationMode: "summary_first", approached: false, meetingMode: "video", lawyerComfortable: true, delayMinutes: 5, chat: [["lawyer", "I reviewed your anonymised dismissal brief and can take this matter. Please approach when ready to start our 30-min consultation."]] },
  { who: "Aiman Hakim", lawyer: "l4", daysAgo: 0, status: "pending", topic: "Dismissal", note: "Sent dismissal summary anonymously for second opinion.", kase: "dismissal", caseId: "case-dismissal-demo", caseTitle: "Dismissed without notice, with two different reasons given", anonymous: true, hideWorkDetails: true, applicationMode: "summary_first", approached: false, meetingMode: "in_person", locationNote: "Discuss meeting spot in chat" },
  { who: "Aiman Hakim", lawyer: "l3", daysAgo: 36, status: "done", topic: "Contracts", note: "Reviewing a new contract before signing.", caseId: "case-contract-demo", caseTitle: "Reviewing a new employment contract before signing", approached: true, chat: [["lawyer", "I reviewed the clauses. The non-compete is wider than usual."], ["me", "Can I ask them to change it?"], ["lawyer", "Yes. I suggest a six-month limit and a clear area."]] },
  { who: "Maya Tan", lawyer: "l2", daysAgo: 12, status: "done", topic: "Contracts", note: "Reviewing a bonus clause." },
  { who: "Ben Chong", lawyer: "l2", daysAgo: 4, status: "done", topic: "Unpaid wages", note: "Unpaid leave encashment." },
  { who: "Sara Ibrahim", lawyer: "l5", daysAgo: 8, status: "done", topic: "Workplace disputes", note: "Industrial Court question." },
];

function build(sp: Spec, i: number, now: number): Consult {
  const lw = LAWYERS.find((l) => l.id === sp.lawyer)!;
  const at = now - sp.daysAgo * DAY - (sp.daysAgo ? (i % 5) * 3600e3 : 0);
  const client = { name: sp.who, email: sp.who === "Aiman Hakim" ? DEMO_EMAIL : ml(sp.who) };
  const caseFile = sp.kase === "dismissal" ? buildCase(client, [DISMISSAL_CHAT.title], DISMISSAL_DOCS, { id: sp.caseId, anonymous: sp.anonymous, hideWorkDetails: sp.hideWorkDetails }) : sp.kase === "wages" ? buildCase(client, [SAMPLE_CHAT.title], SAMPLE_DOCS, { id: sp.caseId, anonymous: sp.anonymous, hideWorkDetails: sp.hideWorkDetails }) : undefined;
  if (caseFile) caseFile.createdAt = at;
  const messages: LawyerMsg[] = (sp.chat ?? []).map(([from, text], k) => ({ id: `s${i}-${k}`, from, text, at: at + (k + 1) * 600e3 }));
  const method = ["Visa •••• 4242", "FPX · Maybank2u", "Touch 'n Go eWallet", "Mastercard •••• 4444"][i % 4];
  const total = lw.fee + Math.round(lw.fee * 0.1);
  const unpaidScreening = sp.applicationMode === "summary_first" && !sp.approached;
  const payment = sp.credit || unpaidScreening ? undefined : { ref: `SBX-${(1000 + i * 37).toString(36).toUpperCase()}${(i * 7919 % 9000 + 1000).toString(36).toUpperCase()}`, receipt: `RC-2026-${String(3000 + i * 13)}`, method, amount: total, at, status: (sp.status === "declined" ? "refunded" : "paid") as "paid" | "refunded", ...(sp.status === "declined" ? { refundedAt: at + DAY } : {}) };
  const open = sp.status === "accepted" || sp.status === "pending";
  const targetAt = open ? now + ((i % 4) * 20 + 3) * 3600e3 : at + 2 * DAY;
  const selectedDate = new Date(targetAt).toISOString().slice(0, 10);
  return {
    id: `seed-${i}`,
    lawyerId: sp.lawyer,
    slot: unpaidScreening ? "Time to be arranged" : slot(at + 2 * DAY),
    at: unpaidScreening ? undefined : targetAt,
    selectedDate: unpaidScreening ? undefined : selectedDate,
    payment,
    fee: lw.fee,
    serviceFee: Math.round(lw.fee * 0.1),
    paidAt: at,
    completedAt: sp.status === "done" ? Math.min(at + 2 * DAY, now) : undefined,
    note: sp.note,
    paidWith: unpaidScreening ? "pending" : sp.credit ? "credit" : "money",
    topic: sp.topic,
    caseId: sp.caseId ?? caseFile?.id,
    caseTitle: sp.caseTitle ?? caseFile?.brief.issue.title ?? sp.note,
    anonymous: sp.anonymous,
    hideWorkDetails: sp.hideWorkDetails,
    applicationMode: sp.applicationMode ?? "direct",
    approached: sp.approached ?? (sp.status === "accepted" || sp.status === "done"),
    meetingMode: unpaidScreening ? undefined : sp.meetingMode ?? "video",
    locationNote: sp.locationNote,
    video: {
      lawyerComfortable: sp.lawyerComfortable ?? true,
      delayMinutes: sp.delayMinutes ?? 0,
      flowAcceptedByLawyer: !unpaidScreening && sp.status !== "pending",
      flowAcceptedByUser: sp.approached ?? false,
    },
    caseFile: unpaidScreening ? undefined : caseFile,
    messages,
    client,
    status: sp.status,
    lawyerActive: sp.status !== "pending",
  };
}

const msg = (id: string, role: ChatMessage["role"], text: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({ id, role, text, ...extra });

function chats(now: number): SavedChat[] {
  return [
    { id: "seed-c1", title: "My employer has not paid my salary", updated: now - 2 * 3600e3, messages: [
      msg("a1", "user", "My employer has not paid my salary for August. What can I do?"),
      msg("a2", "assistant", "I'm sorry you're dealing with this. Here is a general picture for employees in Peninsular Malaysia (demo content).\n\n**What you can usually do**\n- Ask your employer in writing (email or WhatsApp) for the unpaid amount, and keep the messages.\n- If it is not settled, you can make a complaint about unpaid wages to the Department of Labour (JTKSM).\n\n**Please prepare**\n- Your employment contract\n- Payslips or bank statements showing what was paid\n\nThis is general information, not legal advice. For your own situation, please consider speaking to a qualified lawyer.", { sources: [EA] }),
    ] },
    { id: "seed-c2", title: "I was dismissed from my job", updated: now - 26 * 3600e3, messages: [
      msg("b1", "user", "I was dismissed without notice yesterday. Is that allowed?"),
      msg("b2", "assistant", "I'm sorry to hear that. Here is a general picture for employees in Peninsular Malaysia (demo content).\n\n**What you can usually do**\n- If you think the dismissal was without just cause or excuse, you can file a representation within about **60 days**.\n- Check your contract for the notice period.\n\nThis is general information, not legal advice. For your own situation, please consider speaking to a qualified lawyer.", { sources: [IRA20, EA] }),
    ] },
    { id: "seed-c3", title: "How is overtime pay worked out?", updated: now - 5 * DAY, messages: [
      msg("c1", "user", "How is overtime pay worked out?"),
      msg("c2", "assistant", "Overtime rules depend on your **monthly wage** and the **type of work** (demo content).\n\n**In general**\n- Overtime is normally paid at a higher rate than the normal hourly rate.\n- Rest days and public holidays have their own rates.\n\nThis is general information, not legal advice.", { sources: [EA] }),
    ] },
  ];
}

function notifs(now: number): Notif[] {
  const n = (id: string, kind: Notif["kind"], title: string, body: string, ago: number): Notif => ({ id, to: "*", kind, title, body, at: now - ago });
  return [
    n("seed-n1", "lawyer", "New message from your lawyer", "Understood. Keep every message. The first step is a formal letter of demand.", 20 * 60e3),
    n("seed-n2", "status", "Your lawyer accepted the request", "Nurul Aisyah Rahman read your case file. You can chat now.", 3 * 3600e3),
    n("seed-n3", "plan", "You have used 4 of 10 questions today", "Upgrade to AI Plus for unlimited questions.", 5 * 3600e3),
    n("seed-n4", "status", "Your consultation is completed", "Daniel Tan Wei Ming marked your consultation as completed.", 21 * DAY),
    n("seed-n5", "lawyer", "New message from your lawyer", "I reviewed the clauses. The non-compete is wider than usual.", 35 * DAY),
  ];
}

const lawyers = (): LawyerRec[] => [
  { id: "p3", name: "Aziz Rahim", firm: "Rahim Legal", areas: ["Contracts"], location: "Kota Bharu", years: 2, rating: 0, reviews: 0, fee: 60, languages: ["English", "Bahasa Melayu"], bio: "Early-career lawyer.", slots: [], email: "aziz@rahim.example", status: "rejected", certificate: "scan-blurry.jpg", reason: "The certificate image is not readable. Please upload a clear copy.", submittedAt: Date.now() - 6 * DAY, reviewedAt: Date.now() - 5 * DAY },
  { id: "p4", name: "Janet Lau", firm: "Lau & Co", areas: ["Dismissal", "Workplace disputes"], location: "Kuching", years: 8, rating: 0, reviews: 0, fee: 110, languages: ["English", "Mandarin"], bio: "Employment lawyer in Sarawak.", slots: [], email: "janet@lau.example", status: "pending", certificate: "practising-certificate.pdf", submittedAt: Date.now() - 1 * DAY },
];

export function seedDemo() {
  const now = Date.now();
  const set = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
  set("mlk-consults", SPECS.map((s, i) => build(s, i, now)));
  seedAccountData(now);
  set("mlk-notifs", notifs(now));
  set("mlk-lawyers", lawyers());
  set("mlk-methods", { [DEMO_EMAIL]: [{ id: "sm1", type: "card", brand: "Visa", last4: "4242", exp: "08/28", label: "Visa •••• 4242", isDefault: true }, { id: "sm2", type: "fpx", label: "FPX · Maybank2u" }] });
  set("mlk-invoices", [
    { id: "si1", email: DEMO_EMAIL, desc: "AI Plus plan, 1 month", amount: 19.9, at: now - 12 * DAY, ref: "SBX-PLUS1A2B", receipt: "RC-2026-2101", method: "Visa •••• 4242", status: "paid" },
    { id: "si2", email: DEMO_EMAIL, desc: "AI Plus plan, 1 month", amount: 19.9, at: now - 42 * DAY, ref: "SBX-PLUS9Z8Y", receipt: "RC-2026-2044", method: "Visa •••• 4242", status: "paid" },
  ]);
  const seededReviews: Review[] = [
    { id: "r1", lawyerId: "l1", client: "Siti H.", stars: 5, text: "Explained everything clearly and helped me file within the deadline. Very patient.", at: now - 20 * DAY, topic: "Dismissal", reply: "Thank you Siti, glad it worked out." },
    { id: "r2", lawyerId: "l1", client: "Aina Z.", stars: 5, text: "Got my unpaid salary back after the demand letter. Quick replies.", at: now - 12 * DAY, topic: "Unpaid wages" },
    { id: "r3", lawyerId: "l1", client: "Raj K.", stars: 4, text: "Good advice. I wish the session was a little longer.", at: now - 9 * DAY, topic: "Workplace disputes" },
    { id: "r4", lawyerId: "l2", client: "Maya T.", stars: 5, text: "Clear breakdown of my employment contract and overtime rules.", at: now - 10 * DAY, topic: "Contracts" },
    { id: "r5", lawyerId: "l5", client: "Sara I.", stars: 5, text: "Very practical advice for Industrial Relations filing.", at: now - 6 * DAY, topic: "Workplace disputes" },
  ];
  set("mlk-reviews", seededReviews);
  localStorage.setItem(SEED_FLAG, "v4");
}

function seedAccountData(now: number) {
  const set = (k: string, v: unknown) => {
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v));
  };
  const demo = { name: "Aiman Hakim", email: DEMO_EMAIL };
  set(`mlk-chats:${DEMO_EMAIL}`, chats(now));
  const wagesCase = buildCase(demo, [SAMPLE_CHAT.title], SAMPLE_DOCS, { id: "case-wages-demo" });
  const dismissalCase = buildCase(demo, [DISMISSAL_CHAT.title], DISMISSAL_DOCS, { id: "case-dismissal-demo", anonymous: true, hideWorkDetails: true });
  dismissalCase.createdAt = now - 2 * 3600e3;
  const cases: CaseFile[] = [wagesCase, dismissalCase];
  set(`mlk-mycase:${DEMO_EMAIL}`, wagesCase);
  set(`mlk-cases:${DEMO_EMAIL}`, cases);
}

let checked = false;
/** Called once before the first read of stored data. */
export function seedIfNeeded() {
  if (checked) return;
  checked = true;
  try {
    const v = localStorage.getItem(SEED_FLAG);
    if (v === "v3") {
      seedAccountData(Date.now());
      localStorage.setItem(SEED_FLAG, "v4");
    } else if (!v || (v !== "off" && v !== "v4")) seedDemo();
  } catch {}
}
