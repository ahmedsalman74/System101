import type { Metadata } from "next";
import { alternatesFor } from "@/lib/site";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { auth } from "@/auth";
import { FREE_LESSONS, getLesson, isFreeLesson, orderedLessons, t } from "@/content";
import { LessonWorkspace } from "@/components/learn/LessonWorkspace";
import { MembersGate } from "@/components/auth/MembersGate";
import { TopBar } from "@/components/layout/TopBar";
import { Outcomes } from "@/components/learn/parts";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const lesson = getLesson(slug);
  if (!lesson) return {};
  return { title: t(lesson.title, locale), description: t(lesson.summary, locale), alternates: alternatesFor(locale, `/learn/${slug}`) };
}

export default async function LessonPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const lesson = getLesson(slug);
  if (!lesson) notFound();

  if (!isFreeLesson(slug)) {
    const session = await auth();
    if (!session?.user) {
      const tr = await getTranslations({ locale });
      return (
        <div className="bg-app min-h-dvh">
          <TopBar />
          <MembersGate
            title={tr("gate.lessonTitle")}
            body={tr("gate.lessonBody", { free: FREE_LESSONS })}
            cta={tr("gate.cta")}
            callbackUrl={`/${locale}/learn/${slug}`}
            secondary={{ href: `/learn/${orderedLessons[0].slug}`, label: tr("gate.back") }}
            preview={
              <div className="space-y-3">
                <h2 className="font-display text-2xl font-bold text-fg">{t(lesson.title, locale)}</h2>
                <p className="leading-7 text-muted">{t(lesson.summary, locale)}</p>
                <Outcomes lesson={lesson} reachedFraction={0} completed={false} />
              </div>
            }
          />
        </div>
      );
    }
  }
  return <LessonWorkspace key={slug} slug={slug} />;
}
