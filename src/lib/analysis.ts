import type { CaseDoc, CaseFile } from "./case";

/**
 * Demo analysis. The full system produces this with the language model and the knowledge base:
 * it reads each file, extracts the facts, checks the files against each other and the law, and
 * writes the "why a lawyer" assessment. The prototype derives it from prepared sample content.
 */
export type Strength = "strong" | "moderate" | "weak";
export type Priority = "high" | "medium" | "low";
export type Flag = { tone: "ok" | "warn" | "bad"; text: string };

export type Assessment = {
  verdict: "urgent" | "recommended" | "optional";
  headline: string;
  summary: string;
  why: { title: string; detail: string }[];
  aiGave: { point: string; act?: string }[];
  help: { id: string; task: string; detail: string; priority: Priority; due?: string }[];
  goals: string[];
  deadline?: { days: number; label: string; detail: string };
  claim: string;
  strength: Strength;
  strengthNote: string;
};
export type Issue = { issue: string; basis: string; evidence: string; strength: Strength; action: string };
export type DocAnalysis = { confidence: number; extracted: { field: string; value: string }[]; flags: Flag[]; method: string };

export const scenarioOf = (c: CaseFile): "wages" | "dismissal" => (/dismiss/i.test(c.brief.issue.category) ? "dismissal" : "wages");

const WAGES: { a: Assessment; issues: Issue[] } = {
  a: {
    verdict: "recommended",
    headline: "A lawyer is recommended for this case",
    summary: "The facts are clear, but a verbal promise of a higher salary conflicts with the signed contract, and a claim is easier to win with the right evidence and wording.",
    why: [
      { title: "Two salary figures", detail: "The chat says RM 3,500 and the signed contract says RM 3,000. A lawyer decides which amount to claim and how to prove it." },
      { title: "Evidence is mostly informal", detail: "The only proof of the higher amount is a chat message. Written, signed evidence carries more weight." },
      { title: "The next step has a form and a deadline", detail: "A complaint to the Department of Labour must be written correctly and filed on time." },
    ],
    aiGave: [
      { point: "Ask the employer in writing for the unpaid amount and keep the messages.", act: "Employment Act 1955" },
      { point: "If it is not settled, a complaint can be made to the Department of Labour (JTKSM).", act: "Employment Act 1955" },
      { point: "Prepare the contract, payslips and bank statements that show what was paid.", act: "General guidance" },
    ],
    help: [
      { id: "h1", task: "Confirm the correct claim amount", detail: "Decide between RM 3,000 (contract) and RM 3,500 (chat promise) and work out the total owed.", priority: "high" },
      { id: "h2", task: "Draft a letter of demand", detail: "A formal written demand gives the employer a deadline and starts the paper trail.", priority: "high", due: "This week" },
      { id: "h3", task: "Prepare the Department of Labour complaint", detail: "Check the form, the supporting documents and the correct office.", priority: "medium" },
      { id: "h4", task: "Advise on the RM 3,500 promise", detail: "Explain whether a verbal promise can be enforced and what extra proof would help.", priority: "medium" },
    ],
    goals: ["Recover the unpaid August salary.", "Find out if the RM 3,500 promise can be enforced.", "Send a demand that the client can rely on later."],
    deadline: { days: 45, label: "Act within 45 days", detail: "Wage claims should be raised promptly. Delay makes the evidence harder to prove." },
    claim: "About RM 3,000",
    strength: "moderate",
    strengthNote: "The contract and payslip support RM 3,000. The RM 3,500 claim depends on one chat message.",
  },
  issues: [
    { issue: "August 2026 salary unpaid", basis: "Employment Act 1955: wages must be paid on time", evidence: "Contract, July payslip, bank statement", strength: "strong", action: "Letter of demand, then complaint to JTKSM" },
    { issue: "Promised RM 3,500 monthly", basis: "Contract terms and proof of a verbal agreement", evidence: "One chat message", strength: "weak", action: "Ask the employer to confirm in writing" },
    { issue: "Payment date breached", basis: "Contract: salary due by the 7th", evidence: "Contract, bank statement", strength: "strong", action: "Cite the clause in the demand letter" },
  ],
};

const DISMISSAL: { a: Assessment; issues: Issue[] } = {
  a: {
    verdict: "urgent",
    headline: "A lawyer is strongly recommended, and time is short",
    summary: "A dismissal claim has a strict time limit. The employer gave two different reasons and no notice, which is useful, but the client must act quickly and file correctly.",
    why: [
      { title: "A strict time limit applies", detail: "A representation for dismissal normally must be filed within 60 days. Missing it can end the claim." },
      { title: "The employer's reasons conflict", detail: "The letter says restructuring and HR said performance. A lawyer can use this to challenge whether there was just cause." },
      { title: "Possible forced resignation", detail: "HR told the client to resign or be terminated. How this is handled affects the claim." },
      { title: "The remedy needs a decision", detail: "The client must choose between reinstatement and compensation, and the choice changes the strategy." },
    ],
    aiGave: [
      { point: "A dismissed employee can file a written representation with the Director General of Industrial Relations.", act: "IR Act 1967, s.20" },
      { point: "The time limit is normally sixty days from the dismissal.", act: "IR Act 1967, s.20" },
      { point: "Keep the termination letter, the contract and all messages with HR.", act: "General guidance" },
    ],
    help: [
      { id: "h1", task: "Calculate the deadline and file the representation", detail: "Count the 60 days from 14 Oct 2026 and prepare the s.20 representation.", priority: "high", due: "Within 2 weeks" },
      { id: "h2", task: "Assess if there was just cause", detail: "Compare the restructuring reason, the performance remark and the positive appraisal.", priority: "high" },
      { id: "h3", task: "Advise on notice pay", detail: "The contract requires two months' notice. Work out the amount owed.", priority: "medium" },
      { id: "h4", task: "Explain reinstatement versus compensation", detail: "Help the client choose a remedy and set expectations.", priority: "medium" },
      { id: "h5", task: "Check the resignation pressure", detail: "Confirm the client did not sign a resignation letter.", priority: "low" },
    ],
    goals: ["File the dismissal representation on time.", "Show the dismissal was without just cause or excuse.", "Secure notice pay and the best available remedy."],
    deadline: { days: 31, label: "31 days left to file", detail: "Sixty days from 14 Oct 2026. The filing must be received before the limit ends." },
    claim: "Notice pay about RM 8,400, plus remedy",
    strength: "strong",
    strengthNote: "The reasons conflict, no notice was given, and the appraisal is positive.",
  },
  issues: [
    { issue: "Dismissal without just cause", basis: "IR Act 1967, s.20", evidence: "Termination letter, HR chat, appraisal", strength: "strong", action: "File a representation within 60 days" },
    { issue: "No notice or pay in lieu", basis: "Contract: two months' notice", evidence: "Contract, termination letter", strength: "strong", action: "Claim notice pay" },
    { issue: "Pressure to resign", basis: "Constructive dismissal principles", evidence: "HR chat only", strength: "moderate", action: "Confirm no resignation was signed" },
    { issue: "Reason given is inconsistent", basis: "Employer must prove the stated reason", evidence: "Letter vs HR chat vs appraisal", strength: "strong", action: "Use in the representation" },
  ],
};

export function analyse(c: CaseFile) {
  return scenarioOf(c) === "dismissal" ? DISMISSAL : WAGES;
}

const BY_ID: Record<string, DocAnalysis> = {
  d1: { confidence: 91, method: "Chat read line by line; dates, amounts and promises extracted.", extracted: [{ field: "Parties", value: "Employee and manager" }, { field: "Date", value: "12 Sep 2026" }, { field: "Promised salary", value: "RM 3,500 per month" }, { field: "Payment timing", value: "\"Soon\" (no date)" }], flags: [{ tone: "warn", text: "Promise is verbal only and not signed." }, { tone: "ok", text: "Admits August salary is still unpaid." }] },
  d2: { confidence: 97, method: "Contract clauses read; salary, dates and notice terms extracted.", extracted: [{ field: "Employer", value: "Sample Trading Sdn Bhd" }, { field: "Start date", value: "1 Mar 2026" }, { field: "Basic salary", value: "RM 3,000 per month" }, { field: "Pay date", value: "By the 7th" }], flags: [{ tone: "ok", text: "Salary clause is clear and signed." }, { tone: "warn", text: "No allowance or bonus terms found." }] },
  d3: { confidence: 95, method: "Payslip table read; earnings and deductions extracted.", extracted: [{ field: "Period", value: "July 2026" }, { field: "Basic salary", value: "RM 3,000.00" }, { field: "Net pay", value: "RM 2,653.00" }, { field: "Paid on", value: "7 Aug 2026" }], flags: [{ tone: "ok", text: "Matches the contract salary." }] },
  d4: { confidence: 93, method: "Statement transactions read; salary credits matched to the employer name.", extracted: [{ field: "Period", value: "Aug to Sep 2026" }, { field: "Last salary credit", value: "1 Aug 2026" }, { field: "Salary credits since", value: "None" }, { field: "Amount last paid", value: "RM 2,653.00" }], flags: [{ tone: "bad", text: "No August salary credit found." }] },
  e1: { confidence: 96, method: "Letter read; dates, reason and notice terms extracted.", extracted: [{ field: "Issued", value: "14 Oct 2026" }, { field: "Effective", value: "Immediately" }, { field: "Stated reason", value: "Restructuring" }, { field: "Notice or pay in lieu", value: "Not mentioned" }], flags: [{ tone: "bad", text: "No notice given although the contract requires two months." }, { tone: "warn", text: "Reason differs from what HR said in the chat." }] },
  e2: { confidence: 97, method: "Contract clauses read; salary, notice and probation terms extracted.", extracted: [{ field: "Start date", value: "3 Jan 2023" }, { field: "Basic salary", value: "RM 4,200 per month" }, { field: "Notice period", value: "Two months" }, { field: "Probation", value: "Ended 3 Jul 2023" }], flags: [{ tone: "ok", text: "Permanent position confirmed." }] },
  e3: { confidence: 90, method: "Chat read line by line; statements by HR extracted.", extracted: [{ field: "Date", value: "13 Oct 2026" }, { field: "Statement", value: "\"Resign today or we terminate\"" }, { field: "Reason mentioned", value: "Performance" }, { field: "Warnings referred to", value: "None" }], flags: [{ tone: "warn", text: "Possible pressure to resign." }, { tone: "ok", text: "Shows no prior warning." }] },
  e4: { confidence: 94, method: "Form read; ratings and comments extracted.", extracted: [{ field: "Period", value: "2025" }, { field: "Overall rating", value: "Exceeds expectations" }, { field: "Concerns recorded", value: "None" }, { field: "Bonus", value: "One month approved" }], flags: [{ tone: "ok", text: "Contradicts the performance reason." }] },
};

export function docAnalysis(d: CaseDoc): DocAnalysis {
  if (BY_ID[d.id]) return BY_ID[d.id];
  return {
    confidence: d.enc ? 72 : 80,
    method: "File read in the browser after decryption; text and dates extracted (demo).",
    extracted: [{ field: "File name", value: d.name }, { field: "Document type", value: d.kind }, { field: "Date", value: d.date }, ...d.facts.slice(0, 2).map((f, i) => ({ field: `Point ${i + 1}`, value: f }))],
    flags: [{ tone: "warn", text: "Needs a lawyer to confirm the details." }],
  };
}

export const STRENGTH_LABEL: Record<Strength, string> = { strong: "Strong", moderate: "Moderate", weak: "Weak" };
