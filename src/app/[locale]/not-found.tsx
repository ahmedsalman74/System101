import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/layout/Logo";
import { buttonStyles } from "@/components/ui/primitives";

export default function NotFound() {
  const t = useTranslations();
  return (
    <main className="bg-app flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo className="text-2xl" />
      <p className="font-display text-7xl font-bold text-primary">404</p>
      <p className="text-muted">{t("lesson.notFound")}</p>
      <Link href="/learn" className={buttonStyles({ variant: "primary" })}>
        {t("landing.ctaStart")}
      </Link>
    </main>
  );
}
