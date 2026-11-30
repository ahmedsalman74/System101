import { Bot, Check } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { buttonStyles, Card } from "@/components/ui/primitives";

export default async function InterviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "interview" });
  return (
    <div className="bg-app min-h-dvh">
      <TopBar />
      <main id="main" className="mx-auto max-w-2xl px-4 py-14">
        <Card className="p-8 md:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-[#160b02]" style={{ background: "var(--mat-compute)" }}>
              <Bot className="h-6 w-6" aria-hidden />
            </span>
            <span className="rounded-lg bg-warning-fill px-2.5 py-1 text-xs font-semibold text-warning">{t("soon")}</span>
          </div>
          <h1 className="font-display mt-5 text-3xl font-bold tracking-tight text-fg">{t("title")}</h1>
          <p className="mt-3 text-lg leading-8 text-muted">{t("body")}</p>
          <ul className="mt-6 space-y-2.5">
            {(["levels", "lab", "feedback"] as const).map((k) => (
              <li key={k} className="flex items-start gap-2.5 text-fg">
                <Check className="mt-1 h-4 w-4 shrink-0 text-success" aria-hidden />
                {t(`points.${k}`)}
              </li>
            ))}
          </ul>
          <Link href="/challenges" className={buttonStyles({ variant: "primary", size: "lg", className: "mt-8" })}>
            {t("meanwhile")}
          </Link>
        </Card>
      </main>
    </div>
  );
}
