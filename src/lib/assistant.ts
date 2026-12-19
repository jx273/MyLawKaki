import type { Source } from "./types";

/**
 * Demo assistant. It replaces the real backend (FastAPI + RAG + LLM) so the
 * interface can be built and tested first. Keep the `streamAnswer` signature
 * when the real API is connected: it receives the already de-identified
 * question and yields text chunks, then the sources.
 */
export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "sources"; sources: Source[] };

const URL_JTKSM = "https://jtksm.gov.my/en/services/registration-place-employment/acts-guidelines";
const URL_JPP = "https://jpp.mohr.gov.my/en/ems-dismissal-seksyen-20/";
const DEMO_EXCERPT =
  "Demo reference. In the full system, the exact section and the retrieved passage from the knowledge base appear here.";

export const EA: Source = {
  id: "ea1955",
  act: "Employment Act 1955 (Act 265)",
  label: "Relevant provisions",
  excerpt: DEMO_EXCERPT,
  url: URL_JTKSM,
  demo: true,
};
export const IRA20: Source = {
  id: "ira20",
  act: "Industrial Relations Act 1967 (Act 177)",
  label: "Section 20: dismissal representation",
  excerpt:
    "A dismissed employee may file a written representation with the Director General of Industrial Relations, normally within sixty days of the dismissal.",
  url: URL_JPP,
};

const NOT_ADVICE =
  "This is general information, not legal advice. For your own situation, please consider speaking to a qualified lawyer.";

const CJK = /[㐀-鿿]/;
/** Match English words at a word start, and Bahasa Melayu / Chinese terms anywhere in the question. */
function pick(q: string, words: string[]) {
  return words.some((w) => (CJK.test(w) ? q.includes(w) : new RegExp(`\\b${w}`, "i").test(q)));
}

/** Stable English templates. `{employer}` is filled with the masked token or "your employer". The English text is what is stored, and also the dictionary key. */
const R_OUT =
  "That sounds like it is outside what I can help with. I only cover **employment law in Peninsular Malaysia**, such as pay, leave, working hours, contracts, and termination.\n\nFor other legal matters, you can contact the Legal Aid Centres of the Bar Council or the Legal Aid Department, or speak to a lawyer.\n\n" +
  NOT_ADVICE;
const R_DISMISS =
  "I'm sorry to hear that. Here is a general picture for employees in Peninsular Malaysia (demo content).\n\n**What you can usually do**\n- If you think the dismissal was without just cause or excuse, you can file a written representation with the Industrial Relations Department (JPP).\n- This normally has to be done **within 60 days of the dismissal**, so it is worth acting early.\n\n**Please prepare**\n- Your employment contract and any termination letter\n- Payslips and records of your last day of work\n- Messages or emails about the dismissal\n\nTo help you better: when were you dismissed, and what reason did {employer} give?\n\n" +
  NOT_ADVICE;
const R_OT =
  "Overtime rules depend on your **monthly wage** and the **type of work**, so the answer can differ between employees (demo content).\n\n**In general**\n- Overtime is normally paid at a higher rate than your usual hourly pay.\n- The exact rate depends on whether the work was on a normal working day, a rest day, or a public holiday.\n\n**Please prepare**\n- Your contract and payslips\n- A record of the days and hours you worked\n\nTo give you a more precise answer: what is your monthly wage, and on which days did you work extra hours?\n\n" +
  NOT_ADVICE;
const R_LEAVE =
  "Leave entitlements usually depend on your **length of service** and what your **contract** says (demo content).\n\n**A good starting point**\n- Check your contract or staff handbook for your annual, sick, and other leave.\n- The Employment Act sets minimum standards, and your contract may offer more but not less.\n\nHow long have you worked with {employer}, and which type of leave are you asking about?\n\n" +
  NOT_ADVICE;
const R_WAGES =
  "I'm sorry you're dealing with this. Here is a general picture for employees in Peninsular Malaysia (demo content).\n\n**What you can usually do**\n- Ask {employer} in writing (email or WhatsApp) for the unpaid amount, and keep the messages.\n- If it is not settled, you can make a complaint about unpaid wages to the Department of Labour (JTKSM).\n\n**Please prepare**\n- Your employment contract or offer letter\n- Payslips or bank statements showing what was paid\n- Messages about the unpaid wages\n\nTo help you better: roughly how much, and for how many months, is unpaid, and what is your monthly wage?\n\n" +
  NOT_ADVICE;
const R_HI =
  "Hi! I'm MyLawKaki. I can explain employment law in Peninsular Malaysia in plain language, for example about **salary, overtime, leave, contracts, and termination**.\n\nTell me what happened and roughly when, and I'll take it from there.";
const R_MORE =
  "Thanks for sharing. I need a little more detail to point you to the right information (demo content).\n\n- What happened, and roughly when?\n- Is it about pay, working hours, leave, your contract, or termination?\n- What is your monthly wage?\n\n" +
  NOT_ADVICE;

/** Every scripted reply as a template. Used by the dictionary and by `translateReply`. */
export const REPLY_TEMPLATES = [R_OUT, R_DISMISS, R_OT, R_LEAVE, R_WAGES, R_HI, R_MORE];
export const NOT_ADVICE_TEXT = NOT_ADVICE;

const fillEmployer = (tpl: string, employer: string) => tpl.replace("{employer}", () => employer);

/**
 * Translate a stored (English) assistant reply for display. Handles the masked employer token
 * and the partial text while a reply is still streaming. Pass `t` from `useI18n()`.
 */
export function translateReply(text: string, t: (s: string, v?: Record<string, string | number>) => string): string {
  if (!text) return text;
  const hit = t(text);
  if (hit !== text) return hit;
  const tok = text.match(/\[EMPLOYER_\d+\]/)?.[0];
  if (tok) {
    const out = t(text.split(tok).join("{employer}"), { employer: tok });
    if (out !== text) return out;
  }
  const emp = tok ?? "your employer";
  for (const tpl of REPLY_TEMPLATES) {
    const key = fillEmployer(tpl, emp);
    if (key.length > text.length && key.startsWith(text)) {
      const tl = t(tpl.includes("{employer}") && tok ? tpl : key, tok ? { employer: tok } : undefined);
      if (tl === key) return text;
      return tl.slice(0, Math.ceil((tl.length * text.length) / key.length));
    }
  }
  return text;
}

function buildReply(q: string): { text: string; sources: Source[] } {
  const employer = q.match(/\[EMPLOYER_\d+\]/)?.[0] ?? "your employer";
  const words = CJK.test(q) ? Math.ceil(q.replace(/\s/g, "").length / 2) : q.trim().split(/\s+/).length;

  if (pick(q, ["divorce", "custody", "tenan", "landlord", "rent", "criminal", "police", "traffic", "tax", "cerai", "hak penjagaan", "sewa rumah", "tuan tanah", "jenayah", "polis", "trafik", "cukai", "离婚", "房东", "租金", "租房", "刑事", "警察", "交通", "税"])) {
    return { text: R_OUT, sources: [] };
  }
  if (pick(q, ["dismiss", "fired", "sacked", "terminat", "retrench", "laid off", "layoff", "dibuang kerja", "diberhentikan", "berhenti kerja", "dipecat", "pemberhentian", "penamatan", "notis", "ditamatkan", "pemberhentian kerja", "被解雇", "解雇", "辞退", "开除", "裁员", "被炒", "通知期", "终止合同", "被辞"])) {
    return { text: fillEmployer(R_DISMISS, employer), sources: [IRA20, EA] };
  }
  if (pick(q, ["overtime", "ot\\b", "rest day", "working hours", "public holiday", "lebih masa", "kerja lebih", "hari rehat", "waktu bekerja", "cuti umum", "加班", "休息日", "工作时间", "工时", "公共假期"])) {
    return { text: R_OT, sources: [EA] };
  }
  if (pick(q, ["leave", "annual", "sick", "maternity", "holiday", "cuti", "请假", "休假", "年假", "病假", "产假", "假期", "放假"])) {
    return { text: fillEmployer(R_LEAVE, employer), sources: [EA] };
  }
  if (pick(q, ["paid", "salary", "salaries", "wage", "unpaid", "deduct", "gaji", "pay\\b", "upah", "tidak dibayar", "belum dibayar", "tertunggak", "potongan", "bayaran", "工资", "薪水", "薪资", "拖欠", "欠薪", "没发", "不发", "扣钱", "克扣", "扣工资", "未付"])) {
    return { text: fillEmployer(R_WAGES, employer), sources: [EA] };
  }
  if (words <= 3 && !pick(q, ["employ", "job", "work", "boss", "company", "contract", "majikan", "kerja", "bos", "syarikat", "kontrak", "雇主", "工作", "老板", "公司", "合同"])) {
    return { text: R_HI, sources: [] };
  }
  return { text: R_MORE, sources: [] };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function* streamAnswer(
  maskedQuestion: string,
  signal?: AbortSignal,
): AsyncGenerator<StreamEvent> {
  await sleep(600);
  const { text, sources } = buildReply(maskedQuestion);
  const parts = text.split(/(\s+)/);
  for (let i = 0; i < parts.length; i += 3) {
    if (signal?.aborted) return;
    yield { type: "text", text: parts.slice(i, i + 3).join("") };
    await sleep(22);
  }
  if (signal?.aborted) return;
  if (sources.length) yield { type: "sources", sources };
}
