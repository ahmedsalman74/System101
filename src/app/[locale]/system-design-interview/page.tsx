import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { JsonLd } from "@/components/seo/JsonLd";
import { buttonStyles, Card } from "@/components/ui/primitives";
import { getLesson, t } from "@/content";
import { GUIDE } from "@/content/guide";
import { abs, alternatesFor, SITE_NAME } from "@/lib/site";

const PATH = "/system-design-interview";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: t(GUIDE.title, locale),
    description: t(GUIDE.description, locale),
    alternates: alternatesFor(locale, PATH),
    openGraph: { type: "article", title: t(GUIDE.title, locale), description: t(GUIDE.description, locale), url: `/${locale}${PATH}` },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tr = await getTranslations({ locale, namespace: "seo" });
  const url = abs(`/${locale}${PATH}`);

  return (
    <div className="bg-app min-h-dvh">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: t(GUIDE.title, locale),
            description: t(GUIDE.description, locale),
            inLanguage: locale,
            url,
            mainEntityOfPage: url,
            author: { "@type": "Person", name: "Ahmed Salman", url: "https://x.com/ahmedsalman74_" },
            publisher: { "@type": "Organization", name: SITE_NAME, url: abs("/") },
            about: ["System design", "System design interview", "Software architecture", "Distributed systems"],
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: GUIDE.faq.map((f) => ({
              "@type": "Question",
              name: t(f.q, locale),
              acceptedAnswer: { "@type": "Answer", text: t(f.a, locale) },
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: SITE_NAME, item: abs(`/${locale}`) },
              { "@type": "ListItem", position: 2, name: t(GUIDE.title, locale), item: url },
            ],
          },
        ]}
      />
      <TopBar />
      <main id="main" className="mx-auto max-w-3xl px-4 py-12">
        <p className="font-mono text-xs uppercase tracking-wider text-primary">{tr("guideEyebrow")}</p>
        <h1 className="font-display mt-3 text-4xl font-bold leading-tight tracking-tight text-fg md:text-5xl">{t(GUIDE.title, locale)}</h1>
        <p className="mt-5 text-lg leading-8 text-muted">{t(GUIDE.intro, locale)}</p>

        <nav aria-label={tr("contents")} className="mt-8 rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm font-semibold text-fg">{tr("contents")}</p>
          <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {GUIDE.sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-muted hover:text-fg">
                  {i + 1}. {t(s.title, locale)}
                </a>
              </li>
            ))}
            <li>
              <a href="#faq" className="text-muted hover:text-fg">
                {GUIDE.sections.length + 1}. {tr("faq")}
              </a>
            </li>
          </ol>
        </nav>

        <article className="mt-10 space-y-12">
          {GUIDE.sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="font-display text-2xl font-bold tracking-tight text-fg">{t(s.title, locale)}</h2>
              {s.body.map((b, i) => (
                <p key={i} className="mt-3 leading-8 text-muted">
                  {t(b, locale)}
                </p>
              ))}
              {s.bullets && (
                <ul className="mt-4 space-y-2">
                  {s.bullets.map((b, i) => (
                    <li key={i} className="flex gap-3 leading-7 text-fg">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                      <span>{t(b, locale)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {s.lessons && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {s.lessons.map((slug) => {
                    const l = getLesson(slug);
                    return l ? (
                      <Link
                        key={slug}
                        href={`/learn/${slug}`}
                        className="rounded-xl border border-line bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:border-line-strong"
                      >
                        {t(l.title, locale)}
                      </Link>
                    ) : null;
                  })}
                </div>
              )}
            </section>
          ))}

          <section id="faq" className="scroll-mt-24">
            <h2 className="font-display text-2xl font-bold tracking-tight text-fg">{tr("faq")}</h2>
            <div className="mt-4 space-y-3">
              {GUIDE.faq.map((f, i) => (
                <details key={i} className="rounded-2xl border border-line bg-surface p-5" open={i === 0}>
                  <summary className="cursor-pointer font-semibold text-fg">{t(f.q, locale)}</summary>
                  <p className="mt-3 leading-7 text-muted">{t(f.a, locale)}</p>
                </details>
              ))}
            </div>
          </section>
        </article>

        <Card className="mt-12 flex flex-col items-start gap-4 p-7 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-xl font-bold text-fg">{tr("ctaTitle")}</p>
            <p className="mt-1 text-muted">{tr("ctaBody")}</p>
          </div>
          <Link href="/system-design-problems" className={buttonStyles({ variant: "primary", size: "lg" })}>
            {tr("ctaButton")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
          </Link>
        </Card>
      </main>
    </div>
  );
}
