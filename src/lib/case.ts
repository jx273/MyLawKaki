export type DocKind = "chat" | "contract" | "payslip" | "bank" | "letter" | "other";
export type Tone = "support" | "conflict" | "info";

export type CaseDoc = {
  id: string;
  name: string;
  kind: DocKind;
  date: string;
  summary: string;
  facts: string[];
  sample?: boolean;
  /** Set when the file was encrypted in the browser. The ciphertext is kept in the vault. */
  enc?: { fileId: string; size: number; mime: string; fp: string };
  x?: number; // position on the 360 x 420 sky, set when the case file is built
  y?: number;
};

export type CaseLink = { id: string; from: string; to: string; label: string; tone: Tone; detail: string; t?: number };

/** The structured brief a lawyer receives. Same sections every time. */
export type CaseBrief = {
  client: { name: string; email: string; phone: string; location: string };
  employer: { name: string; address: string };
  employment: { position: string; startDate: string; salary: string; contract: string };
  issue: { category: string; title: string; summary: string };
  timeline: { date: string; event: string }[];
  amount: string;
  wants: string;
  openQuestions: string[];
  basedOn: { chats: string[]; documents: number };
};

export type CaseFile = {
  id?: string;
  brief: CaseBrief;
  docs: CaseDoc[];
  links: CaseLink[];
  createdAt: number;
  anonymous?: boolean;
  hideWorkDetails?: boolean;
};

/** Returns a view of the case file with identity and/or work details masked for lawyer screening. */
export function maskCaseFile(c: CaseFile, anonymous?: boolean, hideWorkDetails?: boolean): CaseFile {
  const anon = anonymous ?? c.anonymous;
  const hideWork = hideWorkDetails ?? c.hideWorkDetails;
  if (!anon && !hideWork) return c;
  return {
    ...c,
    anonymous: anon,
    hideWorkDetails: hideWork,
    brief: {
      ...c.brief,
      client: anon
        ? { name: "Anonymous Client", email: "Hidden (anonymous mode)", phone: "Hidden", location: c.brief.client.location }
        : c.brief.client,
      employer: hideWork
        ? { name: "[Hidden employer details]", address: "[Hidden until client reveals]" }
        : c.brief.employer,
      employment: hideWork
        ? { ...c.brief.employment, position: "[Hidden role]", salary: "[Hidden salary]" }
        : c.brief.employment,
    },
  };
}

export const KIND_LABEL: Record<DocKind, string> = {
  chat: "Chat log",
  contract: "Contract",
  payslip: "Payslip",
  bank: "Bank statement",
  letter: "Letter",
  other: "Document",
};

export const TONE_COLOR: Record<Tone, string> = { support: "#5eead4", conflict: "#fbbf24", info: "#a5b4fc" };

/** Demo documents. The real system will read each uploaded file and fill these fields. */
export const SAMPLE_DOCS: CaseDoc[] = [
  { id: "d1", sample: true, name: "WhatsApp chat with manager", kind: "chat", date: "12 Sep 2026", summary: "Chat where the manager promises a higher salary and says August pay will come \"soon\".", facts: ["Manager promised RM 3,500 per month.", "Says August salary will be paid \"soon\".", "No date or amount confirmed in writing."] },
  { id: "d2", sample: true, name: "Employment contract", kind: "contract", date: "1 Mar 2026", summary: "Signed contract between the employee and the company.", facts: ["Basic salary RM 3,000 per month.", "Salary is paid by the 7th of each month.", "No allowance is mentioned."] },
  { id: "d3", sample: true, name: "Payslip, July 2026", kind: "payslip", date: "31 Jul 2026", summary: "Payslip for the last month that was paid.", facts: ["Basic salary RM 3,000.", "Paid on 7 Aug 2026."] },
  { id: "d4", sample: true, name: "Bank statement, Aug to Sep", kind: "bank", date: "Sep 2026", summary: "Shows money received in the employee's account.", facts: ["No salary credit in August or early September.", "Last salary credit was in early August."] },
];

export const SAMPLE_LINKS: CaseLink[] = [
  { id: "k1", from: "d1", to: "d2", label: "Differs from", tone: "conflict", detail: "The promised RM 3,500 in the chat is higher than the RM 3,000 in the signed contract. A verbal promise is harder to prove than the written contract." },
  { id: "k2", from: "d2", to: "d3", label: "Matches", tone: "support", detail: "The July payslip shows the same RM 3,000 basic salary as the contract." },
  { id: "k3", from: "d2", to: "d4", label: "Payment overdue", tone: "conflict", detail: "The contract says salary is due by the 7th, but the bank statement shows no August salary." },
  { id: "k4", from: "d1", to: "d4", label: "Confirms unpaid", tone: "support", detail: "The manager's \"soon\" in the chat supports that August salary was still outstanding." },
];

export const DISMISSAL_DOCS: CaseDoc[] = [
  { id: "e1", sample: true, name: "Termination letter", kind: "letter", date: "14 Oct 2026", summary: "Letter ending employment with immediate effect, giving restructuring as the reason.", facts: ["Employment ended on 14 Oct 2026, effective immediately.", "Reason given: company restructuring.", "No notice period or payment in lieu is mentioned."] },
  { id: "e2", sample: true, name: "Employment contract", kind: "contract", date: "3 Jan 2023", summary: "Signed contract for a permanent position.", facts: ["Basic salary RM 4,200 per month.", "Termination needs two months' written notice.", "Probation ended on 3 Jul 2023."] },
  { id: "e3", sample: true, name: "WhatsApp chat with HR", kind: "chat", date: "13 Oct 2026", summary: "HR tells the employee to resign or be terminated, and says it is about performance.", facts: ["HR says \"resign today or we terminate\".", "HR mentions performance, not restructuring.", "No warning letter was ever issued."] },
  { id: "e4", sample: true, name: "Performance appraisal 2025", kind: "other", date: "Dec 2025", summary: "Annual review signed by the manager.", facts: ["Overall rating: exceeds expectations.", "No performance concerns recorded.", "Bonus of one month approved."] },
];

export const DISMISSAL_LINKS: CaseLink[] = [
  { id: "j1", from: "e1", to: "e2", label: "No notice given", tone: "conflict", detail: "The contract requires two months' written notice, but the letter ends employment immediately and offers no payment in lieu." },
  { id: "j2", from: "e3", to: "e1", label: "Reason differs", tone: "conflict", detail: "HR blames performance in the chat, while the letter blames restructuring. Two different reasons weaken the employer's position." },
  { id: "j3", from: "e4", to: "e3", label: "Contradicts", tone: "support", detail: "The 2025 appraisal rates the employee as exceeding expectations, which does not fit the performance reason mentioned in the chat." },
  { id: "j4", from: "e2", to: "e4", label: "Same employer", tone: "info", detail: "Both documents show the same job, start date and salary, which helps confirm the length of service." },
];

export const DISMISSAL_CHAT = { id: "sample-dismissal", title: "I was dismissed from my job (sample chat)" };

export const SAMPLE_CHAT = { id: "sample", title: "My employer has not paid my salary (sample chat)" };

export function guessKind(name: string): DocKind {
  const n = name.toLowerCase();
  if (/chat|whatsapp|wechat|telegram|message/.test(n)) return "chat";
  if (/contract|agreement|offer/.test(n)) return "contract";
  if (/payslip|salary slip|slip/.test(n)) return "payslip";
  if (/bank|statement/.test(n)) return "bank";
  if (/letter|notice|terminat/.test(n)) return "letter";
  return "other";
}

/** Spread the documents over the sky like a constellation. Deterministic so it does not jump around. */
export function layout(docs: CaseDoc[]): CaseDoc[] {
  const n = docs.length;
  return docs.map((d, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + (i % 2 ? 0.12 : -0.08);
    const rx = n <= 2 ? 70 : 118;
    const ry = n <= 2 ? 90 : 135 + (i % 2) * 14;
    return { ...d, x: Math.round(180 + rx * Math.cos(a)), y: Math.round(205 + ry * Math.sin(a)) };
  });
}

/** Demo builder: the real system will write this brief from the chosen AI chats with an LLM. */
export function buildCase(
  user: { name: string; email: string },
  chatTitles: string[],
  chosen: CaseDoc[],
  opts?: { id?: string; anonymous?: boolean; hideWorkDetails?: boolean },
): CaseFile {
  const docs = layout(chosen);
  const ids = new Set(docs.map((d) => d.id));
  const dismissal = docs.some((d) => d.id.startsWith("e")) || chatTitles.some((t) => /dismiss|terminat|fired/i.test(t));
  const links = (dismissal ? DISMISSAL_LINKS : SAMPLE_LINKS).filter((l) => ids.has(l.from) && ids.has(l.to));
  docs.filter((d) => !d.sample).forEach((d, i) => {
    const target = docs.find((x) => x.sample) ?? docs.find((x) => x.id !== d.id);
    if (target) links.push({ id: `u${i}`, from: d.id, to: target.id, label: "Refers to", tone: "info", detail: "Linked automatically for the demo. The full system will find what this document says about the others." });
  });
  const now = Date.now();
  const id = opts?.id ?? `case-${dismissal ? "dismissal" : "wages"}-${now}`;
  if (dismissal) {
    const brief: CaseBrief = {
      client: { name: user.name, email: user.email, phone: "Not given yet", location: "Kuala Lumpur" },
      employer: { name: "Sample Logistics Sdn Bhd", address: "Not given yet" },
      employment: { position: "Operations executive", startDate: "3 Jan 2023", salary: "RM 4,200 per month (contract)", contract: "Written contract, signed" },
      issue: { category: "Dismissal", title: "Dismissed without notice, with two different reasons given", summary: "The client was told to resign or be terminated, then received a letter ending employment immediately for restructuring. The chat blames performance, and the latest appraisal is positive." },
      timeline: [
        { date: "3 Jan 2023", event: "Started work. Contract signed (RM 4,200 per month, two months' notice)." },
        { date: "Dec 2025", event: "Appraisal: exceeds expectations." },
        { date: "13 Oct 2026", event: "HR tells the client to resign or be terminated (chat)." },
        { date: "14 Oct 2026", event: "Termination letter received, effective immediately." },
      ],
      amount: "Two months' notice pay (about RM 8,400), plus possible reinstatement or compensation",
      wants: "Understand if the dismissal was lawful and what the client can claim.",
      openQuestions: ["Did the client sign any resignation letter?", "Was any warning or show-cause letter ever given?", "Has the client already filed anything with the Industrial Relations Department?"],
      basedOn: { chats: chatTitles, documents: docs.length },
    };
    return { id, brief, docs, links, createdAt: now, anonymous: opts?.anonymous, hideWorkDetails: opts?.hideWorkDetails };
  }
  const brief: CaseBrief = {
    client: { name: user.name, email: user.email, phone: "Not given yet", location: "Selangor (Peninsular Malaysia)" },
    employer: { name: "Sample Trading Sdn Bhd", address: "Not given yet" },
    employment: { position: "Sales executive", startDate: "1 Mar 2026", salary: "RM 3,000 per month (contract)", contract: "Written contract, signed" },
    issue: {
      category: "Unpaid wages",
      title: "August salary unpaid, and a verbal promise of a higher salary",
      summary: "The client has not received the August 2026 salary. The manager promised RM 3,500 per month in a chat, but the signed contract says RM 3,000.",
    },
    timeline: [
      { date: "1 Mar 2026", event: "Started work. Contract signed (RM 3,000 per month)." },
      { date: "7 Aug 2026", event: "July salary paid." },
      { date: "12 Sep 2026", event: "Manager promises RM 3,500 and says August pay will come \"soon\" (chat)." },
      { date: "Mid Sep 2026", event: "August salary still unpaid." },
    ],
    amount: "About RM 3,000 (August salary), plus a possible RM 500 per month if the RM 3,500 promise applies",
    wants: "Get the unpaid salary, and find out if the RM 3,500 promise can be enforced.",
    openQuestions: [
      "Was the RM 3,500 promise ever put in writing or signed?",
      "Has the client asked the employer in writing for the unpaid salary?",
      "Is the client still employed there?",
    ],
    basedOn: { chats: chatTitles, documents: docs.length },
  };
  return { id, brief, docs, links, createdAt: now, anonymous: opts?.anonymous, hideWorkDetails: opts?.hideWorkDetails };
}
