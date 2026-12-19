"use client";

import { Lock, ShieldCheck, Undo2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";

/** Short, honest reassurance shown where a user decides to trust a lawyer or pay. */
export function TrustBar({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  const items = [
    { icon: ShieldCheck, h: "Certificate checked", d: "An admin verifies each practising certificate." },
    { icon: Lock, h: "Held in escrow", d: "The lawyer is paid only after your consultation." },
    { icon: Undo2, h: "Refund if declined", d: "Back to the same method in 3 to 5 working days." },
  ];
  return (
    <ul className={`grid gap-2 ${compact ? "" : "sm:grid-cols-3"}`} aria-label={t("How we protect you")}>
      {items.map(({ icon: I, h, d }) => (
        <li key={h} className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface/80 p-3"><I size={17} className="mt-0.5 shrink-0 text-accent" /><span><span className="block text-sm font-medium">{t(h)}</span>{!compact && <span className="block text-xs text-muted">{t(d)}</span>}</span></li>
      ))}
    </ul>
  );
}
