import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { UserMenu } from "@/components/auth/UserMenu";
import { Logo } from "./Logo";
import { LocaleSwitch, SearchTrigger, ThemeToggle } from "./Controls";
import { NavLinks } from "./NavLinks";
import { GitHubLink } from "./SocialIcons";
import { cn } from "@/lib/utils";

export function TopBar({ start, className }: { start?: ReactNode; className?: string }) {
  const t = useTranslations("nav");
  return (
    <header className={cn("flex h-16 shrink-0 items-center gap-3 px-4 md:px-5", className)}>
      {start}
      <Link href="/" aria-label={t("home")} className="rounded-lg">
        <Logo className="text-lg" />
      </Link>
      <NavLinks className="ms-4 hidden xl:flex" />
      <div className="ms-auto flex items-center gap-2">
        <SearchTrigger className="w-10 justify-center md:w-56 md:justify-start" />
        <GitHubLink label={t("github")} className="hidden sm:flex" />
        <LocaleSwitch />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
