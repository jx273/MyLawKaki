import type { Dict } from "./types";
import { extraReplies, NOT_ADVICE_TEXT, REPLY_TEMPLATES } from "../assistant";

const d: Dict = {};
const add = (en: string, ms: string, zh: string) => { d[en] = { ms, zh }; };

/* ---------- AI assistant: full stored replies (English text is the key) ---------- */
const NA = {
  ms: "Ini ialah maklumat umum, bukan nasihat guaman. Untuk situasi anda sendiri, sila pertimbangkan untuk berunding dengan peguam yang bertauliah.",
  zh: "这只是一般信息，并非法律意见。针对您自己的情况，建议咨询合格的律师。",
};
for (const [en,ms,zh] of extraReplies) {
  add(en+"\n\n"+NOT_ADVICE_TEXT, ms+"\n\n"+NA.ms, zh+"\n\n"+NA.zh);
}
const EMP = { ms: "majikan anda", zh: "你的雇主" };

type R = { ms: string; zh: string };
const REPLIES: R[] = [
  // 0 out of scope
  {
    ms: "Nampaknya itu di luar bidang yang boleh saya bantu. Saya hanya meliputi **undang-undang pekerjaan di Semenanjung Malaysia**, seperti gaji, cuti, waktu bekerja, kontrak dan penamatan kerja.\n\nUntuk hal undang-undang yang lain, anda boleh menghubungi Pusat Bantuan Guaman Majlis Peguam atau Jabatan Bantuan Guaman, atau berunding dengan peguam.\n\n" + NA.ms,
    zh: "这似乎超出了我能协助的范围。我只涵盖**马来半岛的劳动法**，例如薪水、请假、工作时间、合同和终止雇佣。\n\n至于其他法律事务，您可以联系律师公会的法律援助中心或法律援助局，或咨询律师。\n\n" + NA.zh,
  },
  // 1 dismissal
  {
    ms: "Saya bersimpati mendengarnya. Berikut gambaran umum untuk pekerja di Semenanjung Malaysia (kandungan demo).\n\n**Apa yang biasanya boleh anda lakukan**\n- Jika anda rasa pemberhentian itu tanpa sebab atau alasan yang adil, anda boleh memfailkan representasi bertulis kepada Jabatan Perhubungan Perusahaan (JPP).\n- Ini biasanya perlu dibuat **dalam tempoh 60 hari dari tarikh pemberhentian**, jadi eloklah bertindak segera.\n\n**Sila sediakan**\n- Kontrak pekerjaan anda dan surat penamatan (jika ada)\n- Slip gaji dan rekod hari terakhir anda bekerja\n- Mesej atau e-mel tentang pemberhentian itu\n\nUntuk membantu anda dengan lebih baik: bilakah anda diberhentikan, dan apakah sebab yang diberikan oleh {employer}?\n\n" + NA.ms,
    zh: "听到这件事我很抱歉。以下是针对马来半岛员工的一般说明（演示内容）。\n\n**您通常可以做的事**\n- 如果您认为被解雇没有正当理由，可以向劳资关系局（JPP）提交书面申诉。\n- 一般需要在**被解雇后 60 天内**办理，所以建议尽早行动。\n\n**请准备**\n- 您的雇佣合同和解雇通知书（如有）\n- 工资单和最后一个工作日的记录\n- 与解雇有关的信息或电邮\n\n为了更好地帮助您：您是什么时候被解雇的？{employer}给出的理由是什么？\n\n" + NA.zh,
  },
  // 2 overtime
  {
    ms: "Peraturan kerja lebih masa bergantung pada **gaji bulanan** dan **jenis kerja** anda, jadi jawapannya boleh berbeza antara pekerja (kandungan demo).\n\n**Secara amnya**\n- Kerja lebih masa biasanya dibayar pada kadar yang lebih tinggi daripada bayaran sejam biasa anda.\n- Kadar sebenar bergantung pada sama ada kerja itu dibuat pada hari bekerja biasa, hari rehat atau cuti umum.\n\n**Sila sediakan**\n- Kontrak dan slip gaji anda\n- Rekod hari dan jam anda bekerja\n\nUntuk jawapan yang lebih tepat: berapakah gaji bulanan anda, dan pada hari apakah anda bekerja lebih masa?\n\n" + NA.ms,
    zh: "加班的规定取决于您的**月薪**和**工作类型**，所以不同员工的答案可能不同（演示内容）。\n\n**一般来说**\n- 加班费通常比您平时的每小时工资高。\n- 具体费率取决于加班是在普通工作日、休息日还是公共假期。\n\n**请准备**\n- 您的合同和工资单\n- 您上班的日期和时数记录\n\n为了给您更准确的答案：您的月薪是多少？您在哪些日子加班？\n\n" + NA.zh,
  },
  // 3 leave
  {
    ms: "Kelayakan cuti biasanya bergantung pada **tempoh perkhidmatan** dan apa yang tertulis dalam **kontrak** anda (kandungan demo).\n\n**Titik permulaan yang baik**\n- Semak kontrak atau buku panduan kakitangan anda untuk cuti tahunan, cuti sakit dan cuti lain.\n- Akta Kerja menetapkan piawaian minimum, dan kontrak anda boleh menawarkan lebih tetapi tidak boleh kurang.\n\nSudah berapa lama anda bekerja dengan {employer}, dan jenis cuti apakah yang anda tanyakan?\n\n" + NA.ms,
    zh: "请假的权益通常取决于您的**服务年资**和**合同**的内容（演示内容）。\n\n**一个好的起点**\n- 查看您的合同或员工手册，了解年假、病假和其他假期。\n- 《雇佣法》订下了最低标准，合同可以给得更多，但不能更少。\n\n您在{employer}工作多久了？您想了解哪一种假期？\n\n" + NA.zh,
  },
  // 4 wages
  {
    ms: "Maaf anda berdepan dengan perkara ini. Berikut gambaran umum untuk pekerja di Semenanjung Malaysia (kandungan demo).\n\n**Apa yang biasanya boleh anda lakukan**\n- Minta {employer} secara bertulis (e-mel atau WhatsApp) supaya membayar jumlah yang tertunggak, dan simpan mesej tersebut.\n- Jika masih tidak selesai, anda boleh membuat aduan gaji tertunggak kepada Jabatan Tenaga Kerja (JTKSM).\n\n**Sila sediakan**\n- Kontrak pekerjaan atau surat tawaran anda\n- Slip gaji atau penyata bank yang menunjukkan apa yang telah dibayar\n- Mesej tentang gaji yang belum dibayar\n\nUntuk membantu anda dengan lebih baik: kira-kira berapa jumlahnya, untuk berapa bulan gaji tertunggak, dan berapakah gaji bulanan anda?\n\n" + NA.ms,
    zh: "很抱歉您遇到这种情况。以下是针对马来半岛员工的一般说明（演示内容）。\n\n**您通常可以做的事**\n- 以书面形式（电邮或 WhatsApp）向{employer}追讨拖欠的款项，并保留这些信息。\n- 如果仍未解决，您可以向劳工局（JTKSM）投诉拖欠工资。\n\n**请准备**\n- 您的雇佣合同或聘书\n- 显示已支付款项的工资单或银行对账单\n- 与拖欠工资有关的信息\n\n为了更好地帮助您：大约拖欠了多少钱、多少个月？您的月薪是多少？\n\n" + NA.zh,
  },
  // 5 greeting
  {
    ms: "Hai! Saya MyLawKaki. Saya boleh menerangkan undang-undang pekerjaan di Semenanjung Malaysia dalam bahasa yang mudah, contohnya tentang **gaji, kerja lebih masa, cuti, kontrak dan penamatan kerja**.\n\nBeritahu saya apa yang berlaku dan kira-kira bila, dan saya akan bantu dari situ.",
    zh: "您好！我是 MyLawKaki。我可以用简单的语言为您说明马来半岛的劳动法，例如**薪水、加班、请假、合同和终止雇佣**。\n\n请告诉我发生了什么事，大约是什么时候，我会从那里开始协助您。",
  },
  // 6 need more detail
  {
    ms: "Terima kasih kerana berkongsi. Saya memerlukan sedikit lagi butiran untuk menunjukkan maklumat yang tepat (kandungan demo).\n\n- Apa yang berlaku, dan kira-kira bila?\n- Adakah ia tentang gaji, waktu bekerja, cuti, kontrak atau penamatan kerja?\n- Berapakah gaji bulanan anda?\n\n" + NA.ms,
    zh: "谢谢您的分享。我需要多一点细节，才能为您指出合适的信息（演示内容）。\n\n- 发生了什么事？大约是什么时候？\n- 是关于薪水、工作时间、请假、合同还是终止雇佣？\n- 您的月薪是多少？\n\n" + NA.zh,
  },
];
REPLY_TEMPLATES.forEach((tpl, i) => {
  const r = REPLIES[i];
  d[tpl] = { ms: r.ms, zh: r.zh }; // keeps the {employer} placeholder (masked token is passed in by translateReply)
  if (tpl.includes("{employer}")) {
    const lit = tpl.replace("{employer}", "your employer");
    // Chinese has no space before the noun: "{employer}" sits directly in the sentence.
    d[lit] = { ms: r.ms.replace("{employer}", EMP.ms), zh: r.zh.replace("{employer}", EMP.zh) };
  }
});
add(NOT_ADVICE_TEXT, NA.ms, NA.zh);

// Seeded demo chats (src/lib/seed.ts): stored English replies
add(
  "I'm sorry you're dealing with this. Here is a general picture for employees in Peninsular Malaysia (demo content).\n\n**What you can usually do**\n- Ask your employer in writing (email or WhatsApp) for the unpaid amount, and keep the messages.\n- If it is not settled, you can make a complaint about unpaid wages to the Department of Labour (JTKSM).\n\n**Please prepare**\n- Your employment contract\n- Payslips or bank statements showing what was paid\n\nThis is general information, not legal advice. For your own situation, please consider speaking to a qualified lawyer.",
  "Maaf anda berdepan dengan perkara ini. Berikut gambaran umum untuk pekerja di Semenanjung Malaysia (kandungan demo).\n\n**Apa yang biasanya boleh anda lakukan**\n- Minta majikan anda secara bertulis (e-mel atau WhatsApp) supaya membayar jumlah yang tertunggak, dan simpan mesej tersebut.\n- Jika masih tidak selesai, anda boleh membuat aduan gaji tertunggak kepada Jabatan Tenaga Kerja (JTKSM).\n\n**Sila sediakan**\n- Kontrak pekerjaan anda\n- Slip gaji atau penyata bank yang menunjukkan apa yang telah dibayar\n\n" + NA.ms,
  "很抱歉您遇到这种情况。以下是针对马来半岛员工的一般说明（演示内容）。\n\n**您通常可以做的事**\n- 以书面形式（电邮或 WhatsApp）向你的雇主追讨拖欠的款项，并保留这些信息。\n- 如果仍未解决，您可以向劳工局（JTKSM）投诉拖欠工资。\n\n**请准备**\n- 您的雇佣合同\n- 显示已支付款项的工资单或银行对账单\n\n" + NA.zh,
);
add(
  "I'm sorry to hear that. Here is a general picture for employees in Peninsular Malaysia (demo content).\n\n**What you can usually do**\n- If you think the dismissal was without just cause or excuse, you can file a representation within about **60 days**.\n- Check your contract for the notice period.\n\nThis is general information, not legal advice. For your own situation, please consider speaking to a qualified lawyer.",
  "Saya bersimpati mendengarnya. Berikut gambaran umum untuk pekerja di Semenanjung Malaysia (kandungan demo).\n\n**Apa yang biasanya boleh anda lakukan**\n- Jika anda rasa pemberhentian itu tanpa sebab atau alasan yang adil, anda boleh memfailkan representasi dalam tempoh kira-kira **60 hari**.\n- Semak kontrak anda untuk tempoh notis.\n\n" + NA.ms,
  "听到这件事我很抱歉。以下是针对马来半岛员工的一般说明（演示内容）。\n\n**您通常可以做的事**\n- 如果您认为被解雇没有正当理由，可以在大约 **60 天**内提交申诉。\n- 请查看合同中的通知期。\n\n" + NA.zh,
);
add(
  "Overtime rules depend on your **monthly wage** and the **type of work** (demo content).\n\n**In general**\n- Overtime is normally paid at a higher rate than the normal hourly rate.\n- Rest days and public holidays have their own rates.\n\nThis is general information, not legal advice.",
  "Peraturan kerja lebih masa bergantung pada **gaji bulanan** dan **jenis kerja** anda (kandungan demo).\n\n**Secara amnya**\n- Kerja lebih masa biasanya dibayar pada kadar yang lebih tinggi daripada kadar sejam biasa.\n- Hari rehat dan cuti umum mempunyai kadar tersendiri.\n\nIni ialah maklumat umum, bukan nasihat guaman.",
  "加班的规定取决于您的**月薪**和**工作类型**（演示内容）。\n\n**一般来说**\n- 加班费通常比正常的每小时工资高。\n- 休息日和公共假期各有自己的费率。\n\n这只是一般信息，并非法律意见。",
);

/* ---------- AI assistant: sources and suggestion chips ---------- */
add("Relevant provisions", "Peruntukan berkaitan", "相关条文");
add("Section 20: dismissal representation", "Seksyen 20: representasi pemberhentian kerja", "第 20 条：解雇申诉");
add(
  "Demo reference. In the full system, the exact section and the retrieved passage from the knowledge base appear here.",
  "Rujukan demo. Dalam sistem penuh, seksyen yang tepat dan petikan yang diambil daripada pangkalan pengetahuan akan dipaparkan di sini.",
  "演示参考。在完整系统中，这里会显示确切的条文以及从知识库检索到的段落。",
);
add(
  "A dismissed employee may file a written representation with the Director General of Industrial Relations, normally within sixty days of the dismissal.",
  "Pekerja yang diberhentikan boleh memfailkan representasi bertulis kepada Ketua Pengarah Perhubungan Perusahaan, biasanya dalam tempoh enam puluh hari dari tarikh pemberhentian.",
  "被解雇的员工可以向劳资关系总监提交书面申诉，一般须在被解雇后六十天内提出。",
);
// Chips in src/components/AiChat.tsx (data constants displayed there)
add("My employer has not paid my salary", "Majikan saya belum membayar gaji saya", "我的雇主没有发我的薪水");
add("I was dismissed from my job", "Saya diberhentikan kerja", "我被解雇了");
add("How is overtime pay worked out?", "Bagaimanakah bayaran kerja lebih masa dikira?", "加班费是怎么计算的？");
add("How much annual leave should I get?", "Berapa hari cuti tahunan yang patut saya dapat?", "我应该有多少天年假？");
add("How do I calculate overtime pay for my staff?", "Bagaimana saya mengira bayaran kerja lebih masa untuk pekerja saya?", "我该如何计算员工的加班费？");
add("Can I terminate an employee during probation?", "Bolehkah saya menamatkan perkhidmatan pekerja semasa tempoh percubaan?", "我可以在试用期内终止员工的雇佣吗？");
add("Unpaid wages", "Gaji tertunggak", "拖欠工资");
add("Termination", "Penamatan", "终止雇佣");
add("Hours and overtime", "Waktu bekerja dan kerja lebih masa", "工作时间与加班");
add("Leave", "Cuti", "请假");
add("Wages", "Gaji", "工资");
add("Contracts", "Kontrak", "合同");
add("General", "Umum", "一般");
add("All", "Semua", "全部");
add("For you", "Untuk anda", "为您推荐");

/* ---------- Laws (src/lib/content.ts) ---------- */
add("Guideline on flexible working (superseded)", "Garis panduan kerja fleksibel (digantikan)", "弹性工作指引（已被取代）");
add("JTKSM guidelines on wages and leave", "Garis panduan JTKSM tentang gaji dan cuti", "劳工局（JTKSM）有关工资与假期的指引");
add("Act", "Akta", "法令");
add("Guideline", "Garis panduan", "指引");
// Act names (Employment Act 1955, Industrial Relations Act 1967, Employment (Amendment) Act 2022, Minimum Wages Order 2022) stay in English.

/* ---------- FAQs ---------- */
add("How long do I have to file a dismissal complaint?", "Berapa lamakah tempoh untuk saya memfailkan aduan pemberhentian kerja?", "我有多长时间可以提出解雇申诉？");
add(
  "A representation for dismissal must be made within 60 days of the dismissal (check the official page for details).",
  "Representasi pemberhentian kerja mesti dibuat dalam tempoh 60 hari dari tarikh pemberhentian (semak laman rasmi untuk butiran).",
  "解雇申诉必须在被解雇后 60 天内提出（详情请查看官方网页）。",
);
add("Can my employer deduct my salary without telling me?", "Bolehkah majikan saya memotong gaji saya tanpa memberitahu saya?", "雇主可以不通知我就扣我的薪水吗？");
add(
  "Only deductions allowed by the Employment Act are lawful. Ask the AI for the details of your case.",
  "Hanya potongan yang dibenarkan oleh Akta Kerja adalah sah. Tanya AI untuk butiran kes anda.",
  "只有《雇佣法》允许的扣款才是合法的。您可以向 AI 询问您个案的详情。",
);
add("Do I get paid public holidays?", "Adakah saya mendapat gaji pada cuti umum?", "公共假期有薪吗？");
add(
  "Employees covered by the Employment Act are entitled to paid public holidays. The number and which days depend on the state and the contract.",
  "Pekerja yang dilindungi oleh Akta Kerja layak mendapat cuti umum berbayar. Bilangan dan hari yang terlibat bergantung pada negeri dan kontrak.",
  "受《雇佣法》保障的员工可享有带薪公共假期。天数及具体日期取决于所在州属和合同。",
);
add("Is a verbal agreement binding?", "Adakah perjanjian lisan mengikat?", "口头协议具有约束力吗？");
add(
  "A verbal agreement can count, but it is much harder to prove than a signed contract. Keep messages that show what was agreed.",
  "Perjanjian lisan boleh diambil kira, tetapi jauh lebih sukar dibuktikan berbanding kontrak yang ditandatangani. Simpan mesej yang menunjukkan apa yang dipersetujui.",
  "口头协议也可以算数，但比签了名的合同更难证明。请保留能显示双方协议内容的信息。",
);
add("Does the AI replace a lawyer?", "Adakah AI menggantikan peguam?", "AI 可以取代律师吗？");
add(
  "No. The AI gives general information with references. A lawyer gives advice on your own case.",
  "Tidak. AI memberikan maklumat umum beserta rujukan. Peguam memberikan nasihat tentang kes anda sendiri.",
  "不可以。AI 提供附有参考资料的一般信息，律师则针对您自己的个案给出意见。",
);

/* ---------- Law update drafts (content.ts DRAFT_POOL) and sample updates (updates.ts) ---------- */
add("Collected from an official notice (sample)", "Dikumpulkan daripada notis rasmi (contoh)", "收集自官方通告（示例）");
add("Sample draft: notice about a wage-related order", "Draf contoh: notis tentang perintah berkaitan gaji", "示例草稿：有关工资命令的通告");
add(
  "A sample draft that the system collected from an official source. The administrator checks it before it is published.",
  "Draf contoh yang dikumpulkan oleh sistem daripada sumber rasmi. Pentadbir menyemaknya sebelum diterbitkan.",
  "系统从官方来源收集的示例草稿。管理员会在发布前进行审核。",
);
add("Explain in one or two sentences who is affected and what they should check.", "Terangkan dalam satu atau dua ayat siapa yang terjejas dan apa yang perlu mereka semak.", "用一两句话说明谁会受到影响，以及他们应该查看什么。");
add("Sample draft: updated guidance on rest days", "Draf contoh: panduan terkini tentang hari rehat", "示例草稿：休息日的最新指引");
add("A second sample draft about rest days and public holidays.", "Draf contoh kedua tentang hari rehat dan cuti umum.", "第二份示例草稿，内容关于休息日和公共假期。");
add("Say what changes for employees and employers.", "Nyatakan apa yang berubah untuk pekerja dan majikan.", "说明员工和雇主会有什么变化。");
add("Sample draft: model contract of service reminder", "Draf contoh: peringatan tentang kontrak perkhidmatan model", "示例草稿：标准服务合同提醒");
add("A third sample draft about written contracts.", "Draf contoh ketiga tentang kontrak bertulis.", "第三份示例草稿，内容关于书面合同。");
add("Remind users to keep a signed copy of their contract.", "Ingatkan pengguna supaya menyimpan salinan kontrak yang ditandatangani.", "提醒用户保留一份已签署的合同副本。");

add("Sample, 1 Dec 2026", "Contoh, 1 Dis 2026", "示例，2026 年 12 月 1 日");
add("Sample, 24 Nov 2026", "Contoh, 24 Nov 2026", "示例，2026 年 11 月 24 日");
add("Sample, 10 Nov 2026", "Contoh, 10 Nov 2026", "示例，2026 年 11 月 10 日");
add("Sample, 2 Nov 2026", "Contoh, 2 Nov 2026", "示例，2026 年 11 月 2 日");
add("Sample, 20 Oct 2026", "Contoh, 20 Okt 2026", "示例，2026 年 10 月 20 日");
add("Sample, 5 Oct 2026", "Contoh, 5 Okt 2026", "示例，2026 年 10 月 5 日");
add("Sample update: a change to salary payment rules", "Kemas kini contoh: perubahan kepada peraturan pembayaran gaji", "示例更新：薪水支付规定的变更");
add(
  "A demo card showing how a change to wage rules would look. The real system lists the Act or order that changed, and what is new.",
  "Kad demo yang menunjukkan rupa perubahan peraturan gaji. Sistem sebenar akan menyenaraikan Akta atau perintah yang berubah, dan apa yang baharu.",
  "这是一张演示卡片，展示工资规定变更时的样子。真实系统会列出有变动的法令或命令，以及新增的内容。",
);
add("You would see why it matters to you, for example if your pay or deductions are affected.", "Anda akan melihat mengapa ia penting kepada anda, misalnya jika gaji atau potongan anda terjejas.", "您会看到这对您为什么重要，例如您的薪水或扣款是否受到影响。");
add("Sample update: new guidance on leave entitlements", "Kemas kini contoh: panduan baharu tentang kelayakan cuti", "示例更新：假期权益的新指引");
add("A demo card for a new guideline from the Department of Labour about leave.", "Kad demo untuk garis panduan baharu daripada Jabatan Tenaga Kerja tentang cuti.", "这是一张演示卡片，介绍劳工局发布的有关假期的新指引。");
add("If you asked the AI about leave before, you would also get a notification like this.", "Jika anda pernah bertanya AI tentang cuti, anda juga akan menerima pemberitahuan seperti ini.", "如果您之前向 AI 询问过假期问题，也会收到这样的通知。");
add("Sample update: process change for dismissal claims", "Kemas kini contoh: perubahan proses untuk tuntutan pemberhentian kerja", "示例更新：解雇申诉程序的变更");
add("A demo card for a change in how dismissal representations are handled.", "Kad demo untuk perubahan cara representasi pemberhentian kerja dikendalikan.", "这是一张演示卡片，介绍解雇申诉处理方式的变更。");
add("Time limits matter in dismissal cases, so these updates would be marked as important.", "Had masa penting dalam kes pemberhentian kerja, jadi kemas kini ini akan ditandakan sebagai penting.", "解雇案件的时限很重要，所以这类更新会被标示为重要。");
add("Sample update: reminder to give a written contract", "Kemas kini contoh: peringatan untuk memberikan kontrak bertulis", "示例更新：提醒雇主提供书面合同");
add("A demo card reminding employers to give employees a written contract of service.", "Kad demo yang mengingatkan majikan supaya memberikan kontrak perkhidmatan bertulis kepada pekerja.", "这是一张演示卡片，提醒雇主向员工提供书面服务合同。");
add("A written contract makes it easier to prove your salary and notice period.", "Kontrak bertulis memudahkan anda membuktikan gaji dan tempoh notis anda.", "书面合同更容易证明您的薪水和通知期。");
add("Sample update: reminder about overtime records", "Kemas kini contoh: peringatan tentang rekod kerja lebih masa", "示例更新：加班记录提醒");
add("A demo card about keeping records of overtime hours.", "Kad demo tentang menyimpan rekod jam kerja lebih masa.", "这是一张演示卡片，介绍如何记录加班时数。");
add("If you claim unpaid overtime, a log of dates and hours helps.", "Jika anda menuntut kerja lebih masa yang tidak dibayar, log tarikh dan jam akan membantu.", "如果您要追讨未付的加班费，记下日期和时数会有帮助。");
add("Sample update: guidance on paternity leave", "Kemas kini contoh: panduan tentang cuti paterniti", "示例更新：陪产假指引");
add("A demo card about paternity leave days.", "Kad demo tentang hari cuti paterniti.", "这是一张演示卡片，介绍陪产假的天数。");
add("Check your contract to see if it gives more than the minimum.", "Semak kontrak anda untuk melihat sama ada ia memberikan lebih daripada tahap minimum.", "请查看您的合同，是否给予比最低标准更多的假期。");

/* ---------- Lawyers (src/lib/lawyers.ts) ---------- */
add("Dismissal", "Pemberhentian kerja", "解雇");
add("Contracts and agreements", "Kontrak dan perjanjian", "合同与协议");
add("Overtime and leave", "Kerja lebih masa dan cuti", "加班与请假");
add("Workplace disputes", "Pertikaian di tempat kerja", "职场纠纷");
// Slot labels (stored values stay English; translate at display time with t())
add("Today 7:30 PM", "Hari ini 7:30 mlm", "今天晚上 7:30");
add("Tomorrow 10:00 AM", "Esok 10:00 pagi", "明天上午 10:00");
add("Tomorrow 3:00 PM", "Esok 3:00 ptg", "明天下午 3:00");
add("Thu 11:30 AM", "Kha 11:30 pagi", "周四上午 11:30");
add(
  "Helps employees who were dismissed or pushed to resign. Explains your options and the time limits in plain language.",
  "Membantu pekerja yang diberhentikan atau ditekan supaya meletak jawatan. Menerangkan pilihan dan had masa anda dalam bahasa yang mudah.",
  "协助被解雇或被逼辞职的员工，用简单的语言说明您的选择和时限。",
);
add("Focuses on unpaid salary claims and reviewing employment contracts before you sign.", "Menumpukan pada tuntutan gaji tertunggak dan menyemak kontrak pekerjaan sebelum anda menandatanganinya.", "专注于追讨拖欠薪水，以及在您签约前审阅雇佣合同。");
add("Advises both employees and small employers on working hours, overtime, and leave entitlements.", "Menasihati pekerja dan majikan kecil tentang waktu bekerja, kerja lebih masa dan kelayakan cuti.", "为员工和小型雇主提供有关工作时间、加班和假期权益的意见。");
add("Affordable first consultations for people who are unsure where to start.", "Konsultasi pertama yang berpatutan untuk mereka yang tidak pasti bagaimana hendak bermula.", "为不知从何开始的人提供价格实惠的首次咨询。");
add("Experienced with the Industrial Relations Department process and the Industrial Court.", "Berpengalaman dengan proses Jabatan Perhubungan Perusahaan dan Mahkamah Perusahaan.", "熟悉劳资关系局的程序和劳资法庭。");
// Languages and cities shown on cards
add("English", "Bahasa Inggeris", "英语");
add("Bahasa Melayu", "Bahasa Melayu", "马来语");
add("Mandarin", "Mandarin", "华语");
add("Tamil", "Tamil", "淡米尔语");
add("Hokkien", "Hokkien", "福建话");
add("Kuala Lumpur", "Kuala Lumpur", "吉隆坡");
add("Petaling Jaya", "Petaling Jaya", "八打灵再也");
add("Johor Bahru", "Johor Bahru", "新山");
add("Penang", "Pulau Pinang", "槟城");
add("Shah Alam", "Shah Alam", "莎阿南");

/* ---------- Plans (src/lib/plan.ts) ---------- */
add("Free", "Percuma", "免费");
add("AI Plus", "AI Plus", "AI Plus");
add("AI + Lawyer", "AI + Peguam", "AI + 律师");
add("Try the AI with a daily limit.", "Cuba AI dengan had harian.", "试用 AI，每天有次数限制。");
add("For people who only want the AI.", "Untuk mereka yang hanya mahukan AI.", "适合只想使用 AI 的人。");
add("AI plus real lawyer time.", "AI serta masa bersama peguam sebenar.", "AI 加上真人律师的咨询时间。");
add("10 AI questions per day", "10 soalan AI sehari", "每天 10 个 AI 问题");
add("Browse lawyers", "Layari senarai peguam", "浏览律师");
add("Pay per lawyer consultation", "Bayar setiap konsultasi peguam", "律师咨询按次付费");
add("Unlimited AI questions", "Soalan AI tanpa had", "不限次数的 AI 问题");
add("Saved history and case file", "Sejarah dan fail kes disimpan", "保存历史记录和案件档案");
add("2 lawyer consultations (30 min) each month", "2 konsultasi peguam (30 minit) setiap bulan", "每月 2 次律师咨询（30 分钟）");
// Perks rebuilt by perksFor() after the administrator edits a plan
add("1 lawyer consultation (30 min) each month", "1 konsultasi peguam (30 minit) setiap bulan", "每月 1 次律师咨询（30 分钟）");
for (const n of [1, 2, 3, 5, 10, 15, 20, 25, 30, 50, 100]) {
  add(`${n} AI questions per day`, `${n} soalan AI sehari`, `每天 ${n} 个 AI 问题`);
  if (n > 2) add(`${n} lawyer consultations (30 min) each month`, `${n} konsultasi peguam (30 minit) setiap bulan`, `每月 ${n} 次律师咨询（30 分钟）`);
}

/* ---------- Accounts (src/lib/accounts.ts): status words ---------- */
add("active", "aktif", "正常");
add("suspended", "digantung", "已停用");
add("user", "pengguna", "用户");
add("lawyer", "peguam", "律师");
add("admin", "pentadbir", "管理员");

/* ---------- Notifications (src/lib/notify.ts, seed.ts, and pushNotif callers) ---------- */
add("Request sent to your lawyer", "Permintaan dihantar kepada peguam anda", "请求已发送给您的律师");
add("Your lawyer accepted the request", "Peguam anda menerima permintaan", "您的律师已接受请求");
add("Your lawyer declined the request", "Peguam anda menolak permintaan", "您的律师已拒绝请求");
add("Your consultation is completed", "Konsultasi anda telah selesai", "您的咨询已完成");
add("You can now chat about your case.", "Anda kini boleh berbual tentang kes anda.", "您现在可以讨论您的案件了。");
add("Your fee or credit has been returned.", "Yuran atau kredit anda telah dikembalikan.", "您的费用或额度已退回。");
add("You can still read the conversation.", "Anda masih boleh membaca perbualan itu.", "您仍然可以查看对话内容。");
add("New message from your lawyer", "Mesej baharu daripada peguam anda", "您的律师发来新信息");
add("You have used all your questions for today", "Anda telah menggunakan semua soalan untuk hari ini", "您今天的提问次数已用完");
add("1 question left today", "1 soalan lagi untuk hari ini", "今天还剩 1 个提问");
add("Your daily limit resets tomorrow. A plan removes the daily limit.", "Had harian anda ditetapkan semula esok. Pelan akan menghapuskan had harian.", "您的每日次数限制明天会重置。选择套餐可取消每日限制。");
add("A plan removes the daily limit if you need more.", "Pelan akan menghapuskan had harian jika anda memerlukan lebih.", "如果需要更多次数，选择套餐即可取消每日限制。");
add("You have used 4 of 10 questions today", "Anda telah menggunakan 4 daripada 10 soalan hari ini", "您今天已使用 4 个提问（共 10 个）");
add("Upgrade to AI Plus for unlimited questions.", "Naik taraf ke AI Plus untuk soalan tanpa had.", "升级到 AI Plus，即可不限次数提问。");
add("Nurul Aisyah Rahman read your case file. You can chat now.", "Nurul Aisyah Rahman telah membaca fail kes anda. Anda boleh berbual sekarang.", "Nurul Aisyah Rahman 已阅读您的案件档案。您现在可以开始聊天了。");
add("Daniel Tan Wei Ming marked your consultation as completed.", "Daniel Tan Wei Ming telah menandakan konsultasi anda sebagai selesai.", "Daniel Tan Wei Ming 已将您的咨询标记为完成。");
add("Understood. Keep every message. The first step is a formal letter of demand.", "Faham. Simpan semua mesej. Langkah pertama ialah surat tuntutan rasmi.", "明白了。请保留所有信息。第一步是发出正式的追讨信。");
add("I reviewed the clauses. The non-compete is wider than usual.", "Saya telah menyemak klausa-klausa itu. Klausa tidak bersaing lebih luas daripada biasa.", "我审阅了各项条款。竞业限制的范围比一般的要广。");

// Seeded lawyer chat lines (seed.ts)
add("Hello Siti, I have read your file. Do you have the termination letter?", "Helo Siti, saya telah membaca fail anda. Adakah anda mempunyai surat penamatan?", "您好 Siti，我已阅读您的档案。您有解雇通知书吗？");
add("Yes, I uploaded it.", "Ya, saya sudah memuat naiknya.", "有，我已经上传了。");
add("Good. Let's file a representation this week.", "Bagus. Mari kita failkan representasi minggu ini.", "好的。我们这周就提交申诉吧。");
add("Hello Aiman, I have accepted your request and read your case file. How can I help?", "Helo Aiman, saya telah menerima permintaan anda dan membaca fail kes anda. Bagaimana saya boleh membantu?", "您好 Aiman，我已接受您的请求并阅读了您的案件档案。有什么可以帮您的？");
add("Thank you. The manager keeps saying the salary will come soon.", "Terima kasih. Pengurus asyik berkata gaji akan dibayar tidak lama lagi.", "谢谢。经理一直说薪水很快就会发。");
add("Understood. Keep every message. The first step is a formal letter of demand, which I can draft for you.", "Faham. Simpan semua mesej. Langkah pertama ialah surat tuntutan rasmi, yang boleh saya draf untuk anda.", "明白了。请保留所有信息。第一步是发出正式的追讨信，我可以帮您起草。");
add("Please do. How long will the process take?", "Tolong buatkan. Berapa lamakah proses ini?", "麻烦您了。整个过程需要多久？");
add("Hello Rosli, I have read your case file. The 60-day time limit is the first thing we should check.", "Helo Rosli, saya telah membaca fail kes anda. Had masa 60 hari ialah perkara pertama yang perlu kita semak.", "您好 Rosli，我已阅读您的案件档案。我们首先要确认 60 天的时限。");
add("Hello Aiman, thanks for booking. Please tell me about your overtime hours.", "Helo Aiman, terima kasih kerana menempah. Sila ceritakan tentang jam kerja lebih masa anda.", "您好 Aiman，谢谢您的预约。请告诉我您的加班时数。");
add("About 20 hours a month, never paid.", "Kira-kira 20 jam sebulan, tidak pernah dibayar.", "每月大约 20 小时，从来没有给过加班费。");
add("Keep a log with dates. I will explain how the rate is calculated.", "Simpan log beserta tarikh. Saya akan terangkan bagaimana kadar dikira.", "请记下日期。我会为您说明费率是怎么计算的。");
add("Can I ask them to change it?", "Bolehkah saya minta mereka mengubahnya?", "我可以要求他们修改吗？");
add("Yes. I suggest a six-month limit and a clear area.", "Boleh. Saya cadangkan had enam bulan dan kawasan yang jelas.", "可以。我建议限定为六个月，并明确适用的地区。");

// Seeded consultation notes (seed.ts)
add("Dismissed after 4 years, no notice.", "Diberhentikan selepas 4 tahun, tanpa notis.", "工作四年后被解雇，没有通知期。");
add("Manager keeps changing my duties.", "Pengurus asyik menukar tugas saya.", "经理不断更改我的职责。");
add("Two months salary unpaid.", "Gaji dua bulan belum dibayar.", "两个月的薪水没发。");
add("Told to resign or be terminated.", "Disuruh meletak jawatan atau akan ditamatkan.", "被告知要么辞职，要么被解雇。");
add("Harassment complaint was ignored.", "Aduan gangguan tidak dilayan.", "骚扰投诉被置之不理。");
add("Probation ended early.", "Tempoh percubaan ditamatkan lebih awal.", "试用期被提前终止。");
add("Commission not paid.", "Komisen tidak dibayar.", "佣金没有支付。");
add("Transferred without agreement.", "Ditukarkan tanpa persetujuan.", "未经同意就被调职。");
add("Retrenchment package seems low.", "Pakej pemberhentian kerja nampak rendah.", "裁员补偿似乎偏低。");
add("Follow up on final pay.", "Susulan tentang gaji terakhir.", "跟进最后一期薪水。");
add("August salary unpaid and a promise of RM 3,500.", "Gaji Ogos belum dibayar dan dijanjikan RM 3,500.", "八月薪水未发，对方承诺支付 RM 3,500。");
add("Terminated two weeks ago, asking about the deadline.", "Ditamatkan dua minggu lalu, bertanya tentang tarikh akhir.", "两周前被解雇，想了解申诉的期限。");
add("Dismissed yesterday. Need urgent help.", "Diberhentikan semalam. Perlukan bantuan segera.", "昨天被解雇，急需协助。");
add("Employer says they cannot pay overtime.", "Majikan berkata mereka tidak mampu membayar kerja lebih masa.", "雇主说付不起加班费。");
add("Earlier consultation about overtime pay.", "Konsultasi terdahulu tentang bayaran kerja lebih masa.", "之前有关加班费的咨询。");
add("Reviewing a new contract before signing.", "Menyemak kontrak baharu sebelum menandatangani.", "签约前审阅新合同。");
add("Reviewing a bonus clause.", "Menyemak klausa bonus.", "审阅奖金条款。");
add("Unpaid leave encashment.", "Pengeluaran tunai cuti yang tidak dibayar.", "未付的假期折现款。");
add("Industrial Court question.", "Soalan tentang Mahkamah Perusahaan.", "有关劳资法庭的问题。");

// Seeded audit log lines (seed.ts)
add("Published law update", "Menerbitkan kemas kini undang-undang", "发布了法律更新");
add("Rejected lawyer", "Menolak peguam", "拒绝了律师");
add("Approved lawyer", "Meluluskan peguam", "批准了律师");
add("Retired guideline", "Menamatkan garis panduan", "停用了指引");
add("Added law", "Menambah undang-undang", "新增了法律");
add("Changed plan limit", "Menukar had pelan", "更改了套餐限制");
add("Suspended account", "Menggantung akaun", "停用了账户");
add("Rejected draft", "Menolak draf", "拒绝了草稿");
add("Added FAQ", "Menambah Soalan Lazim", "新增了常见问题");
add("Aziz Rahim: certificate image not readable", "Aziz Rahim: imej sijil tidak dapat dibaca", "Aziz Rahim：证书图片无法辨认");
add("AI Plus: unlimited questions confirmed", "AI Plus: soalan tanpa had disahkan", "AI Plus：确认不限次数提问");
add("spam@example.com: repeated abuse reports", "spam@example.com: laporan penyalahgunaan berulang", "spam@example.com：多次被举报滥用");
add("Sample draft: unrelated notice", "Draf contoh: notis tidak berkaitan", "示例草稿：无关的通告");
add("Administrator", "Pentadbir", "管理员");

export default d;
