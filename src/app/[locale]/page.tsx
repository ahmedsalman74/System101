import { ArrowLeft, ArrowRight, Bot, Check, Lock, Star } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { Logo } from "@/components/layout/Logo";
import { BuiltBy, GitHubIcon, REPO_URL } from "@/components/layout/SocialIcons";
import { HeroCta } from "@/components/landing/HeroCta";
import { HeroScene } from "@/components/landing/HeroScene";
import { LessonMini } from "@/components/landing/LessonMini";
import { LiveStats } from "@/components/landing/LiveStats";
import { LabPreview } from "@/components/lab/LabPreview";
import { KindIcon } from "@/components/lab/LabEditor";
import { Card } from "@/components/ui/primitives";
import { RichText } from "@/components/ui/RichText";
import { FREE_LESSONS, getLesson, modules, orderedLessons, t as tx } from "@/content";
import { CATALOG, PALETTE_ORDER } from "@/lab/catalog";
import { CHALLENGES } from "@/lab/challenges";
import { cn } from "@/lib/utils";
import { JsonLd } from "@/components/seo/JsonLd";
import { abs, REPO, SITE_NAME } from "@/lib/site";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  const Arrow = locale === "ar" ? ArrowLeft : ArrowRight;
  const sample = getLesson("load-balancing")!.steps.find((s) => s.id === "round-robin")!;
  const freeSlugs = new Set(orderedLessons.slice(0, FREE_LESSONS).map((l) => l.slug));
  const ch = CHALLENGES[0];

  return (
    <div className="bg-app min-h-dvh">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: SITE_NAME,
            url: abs(`/${locale}`),
            inLanguage: locale,
            description: t("meta.description"),
          },
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: SITE_NAME,
            url: abs("/"),
            logo: abs("/icon.svg"),
            sameAs: [REPO, "https://x.com/ahmedsalman74_"],
          },
          {
            "@context": "https://schema.org",
            "@type": "Course",
            name: locale === "ar" ? "System Design تفاعلي" : "Interactive system design course",
            description: t("meta.description"),
            url: abs(`/${locale}/learn/${orderedLessons[0].slug}`),
            inLanguage: ["en", "ar"],
            isAccessibleForFree: true,
            educationalLevel: "Beginner to advanced",
            teaches: ["System design", "System design interviews", "Load balancing", "Caching", "Database replication", "Message queues", "Microservices", "Distributed systems"],
            provider: { "@type": "Organization", name: SITE_NAME, url: abs("/") },
            offers: { "@type": "Offer", price: 0, priceCurrency: "USD", category: "Free" },
            hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "PT10H" },
          },
        ]}
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        {t("nav.skip")}
      </a>
      <TopBar className="sticky top-0 z-30 border-b border-line/60 bg-bg/80 backdrop-blur" />

      <main id="main">
        {/* ------------------------------------------------------------ hero */}
        <section className="mx-auto max-w-7xl px-4 pb-10 pt-12 text-center md:px-6 lg:pt-16">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-primary shadow-card">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" aria-hidden />
            {t("home.eyebrow")}
          </p>
          <h1 className="font-display mx-auto mt-5 max-w-4xl text-4xl font-bold leading-[1.08] tracking-tight text-fg sm:text-5xl lg:text-[60px]">
            {t("home.title")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-muted">{t("home.subtitle")}</p>
          <div className="mt-8 flex justify-center">
            <HeroCta />
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-4 md:px-6">
          <HeroScene />
          <LiveStats />
        </section>

        {/* ------------------------------------------------------------ ways */}
        <section className="mx-auto max-w-7xl px-4 py-20 md:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-fg md:text-4xl">{t("home.waysTitle")}</h2>
            <p className="mt-3 text-lg leading-8 text-muted">{t("home.waysSubtitle")}</p>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-6">
            <Card className="flex flex-col overflow-hidden lg:col-span-3">
              <div className="aspect-[16/9] bg-stage">
                <LessonMini slug="caching" step="hit" className="h-full w-full px-2 py-4" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-xl font-bold text-fg">{t("home.ways.learn.title")}</h3>
                <p className="mt-2 flex-1 leading-7 text-muted">{t("home.ways.learn.body")}</p>
                <Link href="/learn" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  {t("home.ways.learn.cta")} <Arrow className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </Card>
            <Card className="flex flex-col overflow-hidden lg:col-span-3">
              <LabPreview template="async" className="aspect-[16/9] overflow-hidden bg-stage" />
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-xl font-bold text-fg">{t("home.ways.lab.title")}</h3>
                <p className="mt-2 flex-1 leading-7 text-muted">{t("home.ways.lab.body")}</p>
                <Link href="/lab" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  {t("home.ways.lab.cta")} <Arrow className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </Card>
            <Card className="flex flex-col p-6 lg:col-span-4">
              <div className="flex flex-wrap items-start gap-6">
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl font-bold text-fg">{t("home.ways.challenges.title")}</h3>
                  <p className="mt-2 leading-7 text-muted">{t("home.ways.challenges.body")}</p>
                  <Link href="/challenges" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    {t("home.ways.challenges.cta")} <Arrow className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
                <div className="w-full max-w-xs rounded-2xl bg-surface-2 p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-display font-bold text-fg">#{ch.number} {tx(ch.title, locale)}</p>
                    <span className="flex gap-0.5" aria-hidden>
                      {[1, 2, 3].map((i) => (
                        <Star key={i} className={cn("h-4 w-4", i <= 2 ? "fill-[var(--mat-network)] text-[var(--mat-network)]" : "text-line-strong")} />
                      ))}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {["Errors ≤ 1%", "p95 ≤ 250 ms", "Cost ≤ $800 / month"].map((o, i) => (
                      <li key={o} className="flex items-center gap-2">
                        <span className={cn("flex h-4 w-4 items-center justify-center rounded-full", i < 2 ? "bg-success text-surface" : "border border-line-strong")}>
                          {i < 2 && <Check className="h-3 w-3" strokeWidth={3} aria-hidden />}
                        </span>
                        <span className={i < 2 ? "text-fg" : "text-muted"} dir="ltr">
                          {o}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 font-mono text-xs font-semibold text-primary">+250 XP</p>
                </div>
              </div>
            </Card>
            <Card className="flex flex-col p-6 lg:col-span-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl text-[#160b02]" style={{ background: "var(--mat-compute)" }}>
                <Bot className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="font-display mt-4 flex items-center gap-2 text-xl font-bold text-fg">
                {t("home.ways.interview.title")}
                <span className="rounded-md bg-warning-fill px-1.5 py-0.5 text-[11px] font-semibold text-warning">{t("nav.soon")}</span>
              </h3>
              <p className="mt-2 flex-1 leading-7 text-muted">{t("home.ways.interview.body")}</p>
            </Card>
          </div>
        </section>

        {/* ------------------------------------------------------ components */}
        <section className="border-y border-line bg-surface/60">
          <div className="mx-auto max-w-7xl px-4 py-16 md:px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-fg">{t("home.componentsTitle")}</h2>
              <p className="mt-3 text-lg leading-8 text-muted">{t("home.componentsSubtitle")}</p>
            </div>
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {PALETTE_ORDER.map((k) => (
                <li key={k} className="group rounded-2xl border border-line bg-surface p-3 text-center shadow-card transition-transform duration-200 hover:-translate-y-1">
                  <div className="mx-auto h-24 w-24">
                    <KindIcon kind={k} className="h-full w-full" />
                  </div>
                  <p className="text-sm font-semibold text-fg">{tx(CATALOG[k].name, locale)}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">{tx(CATALOG[k].blurb, locale)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ------------------------------------------------------------ path */}
        <section id="course" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 md:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-fg md:text-4xl">{t("home.pathTitle")}</h2>
            <p className="mt-3 text-lg leading-8 text-muted">{t("home.pathSubtitle")}</p>
          </div>
          <ol className="relative mt-10 space-y-4 before:absolute before:inset-y-4 before:start-[19px] before:w-0.5 before:bg-line md:grid md:grid-cols-3 md:gap-4 md:space-y-0 md:before:hidden">
            {modules.map((m) => (
              <li key={m.id} className="relative ps-14 md:ps-0">
                <span className="absolute start-0 top-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fill font-mono text-sm font-semibold text-primary-on md:hidden">
                  {m.number}
                </span>
                <Card className="h-full p-5">
                  <div className="flex items-center gap-3">
                    <span className="hidden h-9 w-9 items-center justify-center rounded-xl bg-primary-soft font-mono text-sm font-semibold text-primary md:flex">
                      {m.number}
                    </span>
                    <h3 className="font-display text-lg font-bold text-fg">{tx(m.title, locale)}</h3>
                  </div>
                  <ul className="mt-3 space-y-1">
                    {m.lessons.map((slug) => {
                      const l = getLesson(slug)!;
                      const free = freeSlugs.has(slug);
                      return (
                        <li key={slug}>
                          <Link href={`/learn/${slug}`} className="flex min-h-10 items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-fg transition-colors hover:bg-surface-2">
                            <span className="font-medium">{tx(l.title, locale)}</span>
                            {free ? (
                              <span className="shrink-0 rounded-md bg-success-fill px-1.5 py-0.5 text-[11px] font-semibold text-success">{t("home.free")}</span>
                            ) : (
                              <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted">
                                <Lock className="h-3 w-3" aria-hidden />
                                {t("home.account")}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        {/* ------------------------------------------------------- bilingual */}
        <section className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="grid gap-10 rounded-[28px] border border-line bg-surface p-6 shadow-card md:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-fg">{t("landing.bilingualTitle")}</h2>
              <p className="mt-4 text-lg leading-8 text-muted">{t("landing.bilingualBody")}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(["en", "ar"] as const).map((lang) => (
                <div key={lang} className="rounded-2xl bg-surface-2 p-5" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
                  <span className="rounded-md bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary">{lang === "en" ? "English" : "العربية"}</span>
                  <h3 className={cn("mt-3 text-lg font-bold text-fg", lang === "ar" ? "font-arabic" : "font-display")}>{sample.title[lang]}</h3>
                  <p className={cn("mt-2 text-sm leading-7 text-muted", lang === "ar" && "font-arabic")}>
                    <RichText text={sample.body[lang][0]} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------- cta */}
        <section className="mx-auto max-w-7xl px-4 py-20 md:px-6">
          <div className="relative overflow-hidden rounded-[32px] bg-primary-fill p-8 text-primary-on md:p-12">
            <div className="absolute -end-10 -top-6 hidden h-56 w-56 opacity-90 md:block" aria-hidden>
              <KindIcon kind="server" className="h-full w-full" />
            </div>
            <h2 className="font-display max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">{t("home.ctaTitle")}</h2>
            <p className="mt-3 max-w-xl text-lg leading-8">{t("home.ctaBody")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signin?callbackUrl=/learn" className="inline-flex h-12 items-center rounded-xl bg-[#160b02] px-5 text-[15px] font-semibold text-[#fff3e6] transition hover:bg-[#2a1608]">
                {t("home.ctaButton")}
              </Link>
              <Link href={`/learn/${orderedLessons[0].slug}`} className="inline-flex h-12 items-center rounded-xl border border-black/30 px-5 text-[15px] font-semibold text-primary-on hover:bg-black/10">
                {t("home.ctaSecondary")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-8 text-sm text-muted md:flex-row md:items-center md:px-6">
          <Logo className="text-base" />
          <p>{t("landing.footer")}</p>
          <nav className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/system-design-interview" className="hover:text-fg">{t("seo.footerGuide")}</Link>
            <Link href="/system-design-problems" className="hover:text-fg">{t("seo.footerProblems")}</Link>
          </nav>
          <Link href="/privacy" className="hover:text-fg">{locale === "ar" ? "سياسة الخصوصية" : "Privacy policy"}</Link>
          <div className="flex items-center gap-2">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" aria-label={t("nav.github")} className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-fg hover:border-line-strong">
              <GitHubIcon className="h-4 w-4" />
            </a>
            <BuiltBy prefix={t("brand.builtBy")} />
          </div>
        </div>
      </footer>
    </div>
  );
}
