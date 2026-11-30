import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { JsonLd } from "@/components/seo/JsonLd";
import { getLesson, t } from "@/content";
import { PROBLEMS } from "@/content/guide";
import { CHALLENGES, LEVELS } from "@/lab/challenges";
import { abs, alternatesFor } from "@/lib/site";

const PATH = "/system-design-problems";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: t(PROBLEMS.title, locale),
    description: t(PROBLEMS.description, locale),
    alternates: alternatesFor(locale, PATH),
  };
}

export default async function ProblemsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations({ locale });

  return (
    <div className="bg-app min-h-dvh">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t(PROBLEMS.title, locale),
          description: t(PROBLEMS.description, locale),
          numberOfItems: CHALLENGES.length,
          itemListElement: CHALLENGES.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: abs(`/${locale}/challenges/${c.id}`),
            name: t(c.title, locale),
          })),
        }}
      />
      <TopBar />
      <main id="main" className="mx-auto max-w-5xl px-4 py-12">
        <p className="font-mono text-xs uppercase tracking-wider text-primary">{tr("seo.problemsEyebrow")}</p>
        <h1 className="font-display mt-3 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-fg md:text-5xl">
          {t(PROBLEMS.title, locale)}
        </h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-muted">{t(PROBLEMS.intro, locale)}</p>

        {LEVELS.map((level) => (
          <section key={level} id={level} className="mt-12 scroll-mt-24">
            <h2 className="font-display text-2xl font-bold tracking-tight text-fg">{tr(`challenges.levels.${level}`)}</h2>
            <p className="mt-2 max-w-3xl leading-7 text-muted">{tr(`challenges.levelBlurb.${level}`)}</p>
            <ol className="mt-5 grid gap-3 md:grid-cols-2">
              {CHALLENGES.filter((c) => c.level === level).map((c) => (
                <li key={c.id} className="rounded-2xl border border-line bg-surface p-5">
                  <h3 className="font-display text-lg font-bold text-fg">
                    <Link href={`/challenges/${c.id}`} className="hover:text-primary">
                      #{c.number} {t(c.title, locale)}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{t(c.story, locale)}</p>
                  <p className="mt-3 text-sm leading-6 text-fg">
                    <span className="font-semibold">{tr("seo.teaches")} </span>
                    {t(c.hint, locale)}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        ))}

        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold tracking-tight text-fg">{t(PROBLEMS.classicsTitle, locale)}</h2>
          <ul className="mt-5 grid gap-3 md:grid-cols-2">
            {PROBLEMS.classics.map((slug) => {
              const l = getLesson(slug);
              return l ? (
                <li key={slug} className="rounded-2xl border border-line bg-surface p-5">
                  <h3 className="font-display text-lg font-bold text-fg">
                    <Link href={`/learn/${slug}`} className="hover:text-primary">
                      {t(l.title, locale)}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{t(l.summary, locale)}</p>
                </li>
              ) : null;
            })}
          </ul>
          <p className="mt-6">
            <Link href="/system-design-interview" className="font-semibold text-primary hover:underline">
              {tr("seo.readGuide")}
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
