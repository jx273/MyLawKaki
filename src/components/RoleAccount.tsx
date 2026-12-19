"use client";

import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { Avatar, PageHeader } from "./LawyersTab";
import { Segmented } from "./Chips";
import { LangSwitch } from "./LangSwitch";
import { useI18n } from "@/lib/i18n";

/** Account page shared by the lawyer and administrator screens. */
export function RoleAccount({ note }: { note: string }) {
  const { user, signOut } = useAuth();
  const { theme, choose } = useTheme();
  const { t } = useI18n();
  if (!user) return null;
  return (
    <div className="flex h-full flex-col">
      <PageHeader title="Account" />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center gap-4 card rounded-2xl p-5">
            <Avatar name={user.name} size={56} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-semibold">{user.name}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
              <span className="mt-1 inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium capitalize text-accent">{t(user.role ?? "")}</span>
            </div>
          </div>
          <p className="card rounded-2xl p-5 text-sm leading-relaxed text-muted">{t(note)}</p>
          <div className="card flex items-center justify-between gap-3 rounded-2xl p-4"><span className="text-sm font-medium">{t("Appearance")}</span><Segmented label="Appearance" value={theme} onChange={choose} options={[{ id: "system", label: "Auto" }, { id: "light", label: "Light" }, { id: "dark", label: "Dark" }]} /></div>
          <div className="card flex items-center justify-between gap-3 rounded-2xl p-4"><span className="text-sm font-medium">{t("Language")}</span><LangSwitch full /></div>
          <button onClick={signOut} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3 text-sm font-medium"><LogOut size={16} />{t("Sign out")}</button>
        </div>
      </div>
    </div>
  );
}
