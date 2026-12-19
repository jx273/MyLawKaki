"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useDirectory } from "@/lib/directory";
import { PAYMENT_STATUS, rm, type BillingRow, type Invoice } from "@/lib/payments";
import { useStored, type Consult } from "@/lib/store";
import { Receipt } from "./PaymentsView";
import { FIELD, Pill } from "./Chips";
import { PageHeader } from "./LawyersTab";

type Transaction = BillingRow & { payer: string };

export function AdminPayments() {
  const { t, locale } = useI18n();
  const [consultations] = useStored<Consult[]>("mlk-consults", []);
  const [invoices] = useStored<Invoice[]>("mlk-invoices", []);
  const { find } = useDirectory();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const videoPayments = consultations.flatMap((consultation): Transaction[] => {
    const payment = consultation.payment;
    if (!payment || payment.amount <= 0) return [];
    return [{
      ...payment,
      id: consultation.id,
      payer: consultation.client?.name ?? t("Client"),
      desc: t("Consultation with {name}", { name: find(consultation.lawyerId)?.name ?? t("lawyer") }),
      kind: "consult",
    }];
  });
  const planPayments = invoices.map((invoice): Transaction => ({ ...invoice, payer: invoice.email, kind: "plan" }));
  const transactions = [...videoPayments, ...planPayments].sort((left, right) => right.at - left.at);
  const shown = transactions.filter((payment) => `${payment.payer} ${payment.ref} ${payment.desc}`.toLowerCase().includes(query.trim().toLowerCase()));
  const receipt = transactions.find((payment) => payment.ref === selected);
  const date = (at: number) => new Date(at).toLocaleDateString(locale, { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Payments" />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <div className="mx-auto max-w-3xl space-y-3">
          <input className={FIELD} placeholder={t("Search name, reference or description")} aria-label={t("Search transactions")} value={query} onChange={(event) => setQuery(event.target.value)} />
          <ul className="space-y-2">
            {shown.map((payment) => (
              <li key={`${payment.kind}-${payment.id}`}>
                <button onClick={() => setSelected(payment.ref)} className="card flex w-full flex-wrap items-center gap-3 rounded-2xl p-4 text-left hover:border-accent">
                  <span className="min-w-36 flex-1">
                    <span className="block text-sm font-semibold">{t(payment.desc)}</span>
                    <span className="block break-words text-xs text-muted">{payment.payer} · {date(payment.at)}</span>
                    <span className="block text-xs text-muted">{payment.ref}</span>
                  </span>
                  <Pill tone={payment.status === "paid" ? "ok" : "wait"}>{t(PAYMENT_STATUS[payment.status])}</Pill>
                  <span className="text-sm font-semibold tabular-nums">{rm(payment.amount)}</span>
                </button>
              </li>
            ))}
          </ul>
          {shown.length === 0 && <p className="py-8 text-center text-sm text-muted">{t("No transactions match.")}</p>}
        </div>
      </div>
      {receipt && <Receipt r={receipt} who={receipt.payer} onClose={() => setSelected(null)} />}
    </div>
  );
}
