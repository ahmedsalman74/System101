"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/learn", key: "learn", match: "/learn" },
  { href: "/lab", key: "lab", match: "/lab" },
  { href: "/challenges", key: "challenges", match: "/challenges" },
  { href: "/interview", key: "interview", match: "/interview", soon: true },
] as const;

export function NavLinks({ className, vertical = false }: { className?: string; vertical?: boolean }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className={cn(
        vertical ? "flex flex-col gap-1" : "items-center gap-1 rounded-full border border-line bg-surface/70 p-1 backdrop-blur",
        className,
      )}
    >
      {LINKS.map((l) => {
        const active = pathname.startsWith(l.match);
        return (
          <Link
            key={l.key}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
              active ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            {t(l.key)}
            {"soon" in l && l.soon && (
              <span className="rounded-md bg-surface-2 px-1.5 py-px text-[10px] font-semibold text-muted">{t("soon")}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
