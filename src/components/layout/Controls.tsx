"use client";

import { Moon, Search, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { toggleTheme, useTheme } from "@/lib/theme";
import { useUi } from "@/store/ui";
import { Button, Kbd } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const t = useTranslations("theme");
  const label = theme === "dark" ? t("toLight") : t("toDark");
  return (
    <Button variant="outline" size="icon" onClick={toggleTheme} aria-label={label} title={label} className={className}>
      {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
    </Button>
  );
}

/** Switch language while staying on the same page and the same lesson step. */
export function useSwitchLocale() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  return () => {
    const next = locale === "ar" ? "en" : "ar";
    const search = typeof window !== "undefined" ? window.location.search : "";
    router.replace(`${pathname}${search}`, { locale: next, scroll: false });
  };
}

export function LocaleSwitch({ className }: { className?: string }) {
  const t = useTranslations("locale");
  const switchLocale = useSwitchLocale();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={switchLocale}
      aria-label={`${t("label")}: ${t("switchTo")}`}
      className={cn("h-10 px-3", className)}
    >
      <span className={cn("text-sm", "font-arabic")} lang={t("switchToCode") === "AR" ? "ar" : "en"}>
        {t("switchTo")}
      </span>
    </Button>
  );
}

export function SearchTrigger({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const setOpen = useUi((s) => s.setCommandOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cn(
        "flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-sm text-muted transition-colors duration-200 hover:bg-surface-2",
        className,
      )}
      aria-label={t("search")}
    >
      <Search className="h-4 w-4 shrink-0" aria-hidden />
      <span className="hidden truncate md:inline">{t("search")}</span>
      <span className="ms-auto hidden items-center gap-1 md:flex" dir="ltr">
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
      </span>
    </button>
  );
}
