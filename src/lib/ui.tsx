"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useI18n } from "./i18n";

type UiCtx = {
  plansOpen: boolean;
  openPlans: () => void;
  closePlans: () => void;
  notifOpen: boolean;
  openNotifs: () => void;
  closeNotifs: () => void;
  lawsOpen: boolean;
  openLaws: () => void;
  closeLaws: () => void;
  toast: (msg: string) => void;
};
const Ctx = createContext<UiCtx | null>(null);

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [plansOpen, setPlansOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [lawsOpen, setLawsOpen] = useState(false);
  const { t } = useI18n();
  const [msg, setMsg] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(""), 2600);
  }, []);
  return (
    <Ctx.Provider value={{
      plansOpen,
      openPlans: () => setPlansOpen(true),
      closePlans: () => setPlansOpen(false),
      notifOpen,
      openNotifs: () => setNotifOpen(true),
      closeNotifs: () => setNotifOpen(false),
      lawsOpen,
      openLaws: () => setLawsOpen(true),
      closeLaws: () => setLawsOpen(false),
      toast,
    }}>
      {children}
      {msg && (
        <div role="status" aria-live="polite" className="fixed bottom-24 left-1/2 z-[80] flex max-w-[90vw] items-center gap-2 rounded-full bg-fg px-4 py-2.5 text-sm font-medium text-bg shadow-lg lg:bottom-8" style={{ animation: "toast-in .25s ease-out both" }}>
          <CheckCircle2 size={16} className="shrink-0" />
          {t(msg)}
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useUi() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useUi must be used inside UiProvider");
  return c;
}
