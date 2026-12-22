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
const URL_JPP = "https://jpp.mohr.gov.my/wp-content/uploads/2025/02/Representation-Form-S20.pdf";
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

type Persona = "employee" | "employer";
type Text = [string, string, string];
const guidance = {
  dismiss: [
    "Review the probation terms, reasons for the proposed dismissal, performance records and any response from the employee. Ask a lawyer to review the proposed process before acting. Probation alone does not answer this question.",
    "Semak syarat percubaan, sebab cadangan penamatan, rekod prestasi dan jawapan pekerja. Minta peguam menyemak proses sebelum bertindak. Status percubaan sahaja tidak menjawab soalan ini.",
    "请先核对试用条款、拟解雇原因、绩效记录及员工的回应，并在行动前请律师审阅程序。单凭试用期身份无法判断能否解雇。"],
  overtime: [
    "For each staff member, check the type of work, wage, normal hours and actual hours. Separate ordinary days, rest days and public holidays before checking the applicable rate with JTKSM.",
    "Semak jenis kerja, gaji serta waktu kerja biasa dan sebenar setiap pekerja. Asingkan hari biasa, hari rehat dan cuti umum sebelum menyemak kadar dengan JTKSM.",
    "请逐一核对员工的工作类型、工资、正常工时和实际工时，并区分普通工作日、休息日和公共假日，再向劳工局核实适用费率。"],
  leave: [
    "Check the employee’s start date, length of service, leave category and days already taken. Compare the contract and leave policy with the applicable minimum before confirming the balance.",
    "Semak tarikh mula pekerja, tempoh perkhidmatan, jenis cuti serta cuti yang diambil. Bandingkan kontrak dan polisi dengan minimum yang terpakai sebelum mengesahkan baki.",
    "请核对员工入职日期、服务年限、假期种类和已休天数。确认余额前，将合同与休假政策对照适用的最低标准。"],
  wages: [
    "Check the payroll period, amount due and bank transfer records. Tell the employee which payment you are checking, document any correction and seek prompt advice about outstanding wages.",
    "Semak tempoh gaji, amaun tertunggak dan rekod pindahan bank. Maklumkan pekerja tentang bayaran yang disemak, catat pembetulan dan dapatkan nasihat segera tentang tunggakan.",
    "请核对发薪周期、应付金额与转账记录，向员工说明正在核查哪笔款项，记录更正并尽快就欠薪寻求意见。"],
  contract: [
    "When drafting an employment contract, spell out the job, place of work, start date, wages, hours, leave and notice terms. Ask a lawyer to check which additional terms apply to this job before issuing the offer.",
    "Dalam draf kontrak, nyatakan tugas, tempat kerja, tarikh mula, gaji, waktu kerja, cuti dan notis. Minta peguam menyemak syarat tambahan sebelum menawarkan pekerjaan.",
    "拟定雇佣合同时，写明职责、工作地点、入职日期、薪酬、工时、假期和通知期。发出聘书前，请律师核对该职位另需哪些条款。"],
  read: [
    "Before signing, compare the job, start date, pay, hours, leave and notice terms with your offer letter. Ask for any unclear promises in writing and flag unusual clauses for a lawyer.",
    "Sebelum menandatangani, bandingkan tugas, tarikh mula, gaji, waktu kerja, cuti dan notis dengan surat tawaran. Dapatkan penjelasan bertulis dan rujuk klausa luar biasa kepada peguam.",
    "签约前，请将职责、入职日期、薪酬、工时、假期和通知期与聘书逐项比较。对口头承诺要求书面确认，把有疑问的条款交给律师审阅。"],
  deduct: [
    "Identify the proposed deduction, its basis and calculation. Check whether any permission or limit applies before changing payroll. Give the employee a clear breakdown.",
    "Kenal pasti potongan yang dicadang, asas dan kiraannya. Semak keperluan kebenaran atau had sebelum melaras gaji. Berikan butiran kepada pekerja.",
    "请先确定扣薪项目、依据与计算方法，更改工资单前核实是否需要许可或受金额限制，并向员工提供明细。"],
  deducted: [
    "Compare the deduction on your payslip with your contract. Ask payroll for the reason, calculation and any authorisation in writing. Keep the reply and check disputed items with JTKSM or a lawyer.",
    "Bandingkan potongan pada slip gaji dengan kontrak. Minta sebab, pengiraan dan kebenaran secara bertulis. Simpan jawapan dan semak pertikaian dengan JTKSM atau peguam.",
    "请将工资单上的扣款与合同核对，向薪资部门索取书面理由、计算方式和相关授权。保留答复，向劳工局或律师核实争议项目。"],
  employerMore: [
    "Which staff matter are you reviewing? Describe the issue and approximate dates without identifying the employee. I can help with pay, deductions, working hours, leave, contracts or dismissal.",
    "Apakah isu pekerja yang sedang disemak? Nyatakan masalah dan anggaran tarikh tanpa mendedahkan identiti pekerja. Saya boleh membantu tentang gaji, potongan, waktu kerja, cuti, kontrak atau penamatan.",
    "你想了解哪类员工事务？请说明问题及大致日期，避免透露员工身份。可询问薪资、扣款、工时、假期、合同或解雇问题。"],
} satisfies Record<string, Text>;

const prompts = {
  dismiss: ["Keep the dated notice, employment terms and relevant correspondence.", "Simpan notis bertarikh, syarat pekerjaan dan surat-menyurat berkaitan.", "请保留注明日期的通知、雇佣条款及往来记录。"],
  overtime: ["Compare the duty roster, time records and payslip.", "Bandingkan jadual tugas, rekod waktu dan slip gaji.", "请对照排班表、工时记录和工资单。"],
  leave: ["Check the start date and leave ledger against the leave policy.", "Bandingkan tarikh mula dan rekod cuti dengan polisi cuti.", "请按休假政策核对入职日期和休假记录。"],
  contract: ["Compare the offer letter and the latest contract, including amendments.", "Bandingkan surat tawaran dan kontrak terkini termasuk pindaan.", "请对照聘书与最新版合同，包括补充条款。"],
  wages: ["Match the payslip to the payment date and amount received.", "Padankan slip gaji dengan tarikh dan amaun bayaran.", "请对照工资单、到账日期和收款金额。"],
  deduct: ["Check the payslip entry, calculation and any written permission.", "Semak butiran pada slip gaji, pengiraan dan kebenaran bertulis.", "请核对工资单扣款项目、计算方式和书面许可。"],
} satisfies Record<string, Text>;
type Topic = keyof typeof prompts;
const timeTip: Text = ["Record the date of the event and check the relevant deadline promptly with the authority or a lawyer.", "Catat tarikh kejadian dan segera semak had masa dengan pihak berkuasa atau peguam.", "请记录事件日期，并尽快向主管机构或律师核实期限。"];
const simpleTip: Text = ["Start with one check.", "Mulakan dengan satu semakan.", "先核实一件事。"];
const documentTip: Text = ["Prepare only the records relevant to this issue.", "Sediakan rekod berkaitan isu ini sahaja.", "只需准备与问题相关的资料。"];
const tips = [documentTip, timeTip, simpleTip];
const withTip = (p: Text, tip: Text) => p.map((v,i) => tip[i]+" "+v) as Text;
export const extraReplies = [...Object.values(guidance), ...Object.values(prompts).flatMap(p => tips.map(t => withTip(p,t)))];
const reply = (v: Text) => v[0] + "\n\n" + NOT_ADVICE;

function recognise(q: string): Topic | undefined {
  if (pick(q, ["dismiss", "fired", "sacked", "terminat", "retrench", "laid off", "layoff", "dibuang kerja", "diberhentikan", "dipecat", "pemberhentian", "penamatan", "ditamatkan", "pecat", "解雇", "开除", "炒鱿鱼", "辞退", "裁员", "终止雇佣"])) return "dismiss";
  if (pick(q, ["deduct", "potong", "tolak gaji", "扣薪", "扣款", "扣工资", "扣除"])) return "deduct";
  if (pick(q, ["overtime", "ot\\b", "rest day", "working hours", "public holiday", "lebih masa", "kerja lebih", "hari rehat", "waktu bekerja", "cuti umum", "加班", "休息日", "工作时间", "工时", "公共假期"])) return "overtime";
  if (pick(q, ["leave", "annual leave", "sick leave", "maternity", "holiday", "cuti", "请假", "休假", "年假", "病假", "产假", "假期", "放假"])) return "leave";
  if (pick(q, ["paid", "salary", "salaries", "wage", "unpaid", "gaji", "pay\\b", "upah", "tidak dibayar", "belum dibayar", "tertunggak", "bayaran", "工资", "薪水", "薪资", "拖欠", "欠薪", "没发"])) return "wages";
  if (pick(q, ["contract", "offer letter", "kontrak", "surat tawaran", "合同", "合约", "聘书"])) return "contract";
}

export function buildReply(q: string, persona: Persona = "employee", history: string[] = []): { text: string; sources: Source[] } {
  const employer = q.match(/\[EMPLOYER_\d+\]/)?.[0] ?? "your employer";
  const words = CJK.test(q) ? Math.ceil(q.replace(/\s/g, "").length / 2) : q.trim().split(/\s+/).length;

  if (pick(q, ["divorce", "custody", "tenan", "landlord", "rent", "criminal", "police", "traffic", "tax", "cerai", "hak penjagaan", "sewa rumah", "tuan tanah", "jenayah", "polis", "trafik", "cukai", "离婚", "房东", "租金", "租房", "刑事", "警察", "交通", "税"])) {
    return { text: R_OUT, sources: [] };
  }

  const follow = ["What documents should I prepare?", "What are the time limits?", "Explain in simpler words"].indexOf(q);
  const topic = follow < 0 ? recognise(q) : history.slice().reverse().map(recognise).find(Boolean);
  if (topic) {
    const sources = topic === "dismiss" ? [IRA20, EA] : [EA];
    if (follow >= 0) return {text: reply(withTip(prompts[topic], tips[follow])), sources};
    if (persona === "employer") return { text: reply(guidance[topic]), sources };
    const response = { dismiss: R_DISMISS, leave: R_LEAVE, overtime: R_OT, wages: R_WAGES,
      contract: reply(guidance.read), deduct: reply(guidance.deducted) };
    return { text: fillEmployer(response[topic], employer), sources };
  }
  if (persona === "employer") return {text: reply(guidance.employerMore), sources: []};
  if (words <= 3 && !pick(q, ["employ", "job", "work", "boss", "company", "contract", "majikan", "kerja", "bos", "syarikat", "kontrak", "雇主", "工作", "老板", "公司", "合同"])) {
    return { text: R_HI, sources: [] };
  }
  return { text: R_MORE, sources: [] };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function* streamAnswer(
  maskedQuestion: string,
  signal?: AbortSignal,
  persona: Persona = "employee", history: string[] = [],
): AsyncGenerator<StreamEvent> {
  await sleep(600);
  const { text, sources } = buildReply(maskedQuestion, persona, history);
  const parts = text.split(/(\s+)/);
  for (let i = 0; i < parts.length; i += 3) {
    if (signal?.aborted) return;
    yield { type: "text", text: parts.slice(i, i + 3).join("") };
    await sleep(22);
  }
  if (signal?.aborted) return;
  if (sources.length) yield { type: "sources", sources };
}
