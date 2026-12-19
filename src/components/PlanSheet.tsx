"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { addInvoice } from "@/lib/payments";
import { GatewaySheet } from "./GatewaySheet";
import { useAuth } from "@/lib/auth";
import { usePlan, usePlans, type PlanId } from "@/lib/plan";
import { useUi } from "@/lib/ui";
import { useI18n } from "@/lib/i18n";

export function PlanSheet() {
  const { t } = useI18n();
  const { plansOpen, closePlans } = useUi();
  const { requireAuth } = useAuth();
  const { state, setState } = usePlan();
  const { plans } = usePlans();
  const { user } = useAuth();
  const { toast } = useUi();
  const [pay, setPay] = useState<PlanId | null>(null);
  if (!plansOpen) return null;
  const buying = plans.find((x) => x.id === pay);

  const choose = (id: PlanId) =>
    requireAuth(() => {
      const p = plans.find((x) => x.id === id)!;
      if (p.price > 0) return setPay(id);
      setState({ plan: id, credits: p.lawyerCredits });
      closePlans();
    });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t("Choose a plan")}>
      <div className="absolute inset-0 bg-black/40" style={{ animation: "fade-in .2s" }} onClick={closePlans} />
      <div className="relative max-h-[88dvh] w-full overflow-y-auto rounded-t-[28px] bg-surface p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-xl sm:max-w-lg sm:rounded-[28px]" style={{ animation: "sheet-up .25s ease-out" }}>
        <button onClick={closePlans} aria-label={t("Close")} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full hover:bg-user"><X size={20} /></button>
        <h2 className="font-display text-2xl font-semibold">{t("Choose a plan")}</h2>
        <p className="mt-1 text-sm text-muted">{t("Only want the AI? Pick AI Plus. Want a lawyer too? Lawyer time is included in AI + Lawyer. You can also pay per consultation.")}</p>
        <div className="mt-4 space-y-3">
          {plans.map((p) => {
            const on = state.plan === p.id;
            return (
              <div key={p.id} className={`relative rounded-2xl border p-4 ${on ? "border-accent bg-accent-soft" : p.id === "pro" ? "border-gold shadow-md" : "border-line"}`}>
                {p.id === "pro" && <span className="absolute -top-2.5 right-4 rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-semibold text-bg">{t("Most chosen")}</span>}
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-xl font-semibold">{t(p.name)}</h3>
                  <p><span className="font-display text-2xl font-semibold">RM {p.price}</span><span className="text-sm text-muted"> {t("/ month")}</span></p>
                </div>
                <p className="text-sm text-muted">{t(p.blurb)}</p>
                <ul className="mt-2 space-y-1 text-sm">{p.perks.map((k) => <li key={k} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-gold" />{t(k)}</li>)}</ul>
                {p.lawyerCredits > 0 && <p className="mt-2 rounded-xl bg-gold-soft px-3 py-2 text-xs text-gold">{t("Booked one by one, {n} consultations at about RM 90 cost RM {cost}. You save RM {save} a month.", { n: p.lawyerCredits, cost: p.lawyerCredits * 90, save: Math.max(0, p.lawyerCredits * 90 - p.price) })}</p>}
                <button onClick={() => choose(p.id)} disabled={on} className={`mt-3 w-full rounded-2xl py-2.5 text-sm font-semibold ${on ? "bg-user text-muted" : "bg-accent text-accent-fg"}`}>{on ? t("Current plan") : p.price === 0 ? t("Switch to Free") : t("Choose {plan}", { plan: t(p.name) })}</button>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-center text-xs text-muted">{t("Prototype: sandbox payment only. Subscriptions renew monthly and can be cancelled any time.")}</p>
        {buying && (
          <GatewaySheet amount={buying.price} title={t("{plan} plan · monthly subscription", { plan: t(buying.name) })} payee="MyLawKaki Sdn Bhd" lines={[{ label: t("{plan} (1 month)", { plan: t(buying.name) }), value: `RM ${buying.price.toFixed(2)}` }, { label: t("Renews"), value: t("Monthly, cancel any time") }]} onClose={() => setPay(null)}
            onSuccess={(r) => { setState({ plan: buying.id, credits: buying.lawyerCredits }); if (user) addInvoice({ email: user.email, desc: `${buying.name} plan, 1 month`, amount: r.amount, at: Date.now(), ref: r.ref, receipt: r.receipt, method: r.method, status: "paid" }); setPay(null); closePlans(); toast(t("You are now on {plan}", { plan: t(buying.name) })); }} />
        )}
      </div>
    </div>
  );
}
