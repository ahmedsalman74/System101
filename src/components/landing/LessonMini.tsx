"use client";

import { useLocale } from "next-intl";
import { getLesson } from "@/content";
import { IsoCanvas } from "@/components/iso/IsoCanvas";

/** A single lesson step rendered as a small, live illustration. */
export function LessonMini({ slug, step, className }: { slug: string; step: string; className?: string }) {
  const locale = useLocale();
  const lesson = getLesson(slug)!;
  const s = lesson.steps.find((x) => x.id === step) ?? lesson.steps[0];
  return <IsoCanvas lesson={lesson} step={s} locale={locale} className={className} ariaLabel={lesson.title.en} />;
}
