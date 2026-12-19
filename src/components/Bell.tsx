"use client";

import { Bell } from "lucide-react";
import { useInbox } from "@/lib/notify";
import { useUi } from "@/lib/ui";
import { useI18n } from "@/lib/i18n";

/** Opens the notification inbox. Shows how many items are unread. */
export function BellButton() {
  const { t } = useI18n();
  const { unread } = useInbox();
  const { openNotifs } = useUi();
  return (
    <button onClick={openNotifs} aria-label={unread ? t("Notifications, {n} unread", { n: unread }) : t("Notifications")} className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-user hover:text-fg">
      <Bell size={19} />
      {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold leading-none text-bg">{unread}</span>}
    </button>
  );
}
