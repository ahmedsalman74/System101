"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getLesson, orderedLessons, t as tx } from "@/content";
import { useProgress } from "@/store/progress";
import { buttonStyles } from "@/components/ui/primitives";

export function HeroCta() {
  const t = useTranslations("landing");
  const locale = useLocale();
  const last = useProgress((s) => s.lastLesson);
  const resume = last ? getLesson(last) : undefined;
  const Arrow = locale === "ar" ? ArrowLeft : ArrowRight;

  return (
    <div className="flex flex-wrap gap-3">
      <Link
        href={`/learn/${resume?.slug ?? orderedLessons[0].slug}`}
        className={buttonStyles({ variant: "primary", size: "lg" })}
      >
        {resume ? t("ctaResume", { title: tx(resume.title, locale) }) : t("ctaStart")}
        <Arrow className="h-4 w-4" aria-hidden />
      </Link>
      <a href="#course" className={buttonStyles({ variant: "outline", size: "lg" })}>
        {t("ctaBrowse")}
      </a>
    </div>
  );
}
