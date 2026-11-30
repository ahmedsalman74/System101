import type { Metadata } from "next";
import { alternatesFor } from "@/lib/site";
import { Trophy } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { auth } from "@/auth";
import { t as tx } from "@/content";
import { CHALLENGES, LEVELS, type Level } from "@/lab/challenges";
import { getChallengeResults, getUser, leaderboard } from "@/server/db";
import { Link } from "@/i18n/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { MembersGate } from "@/components/auth/MembersGate";
import { Avatar } from "@/components/auth/UserMenu";
import { buttonStyles, Card } from "@/components/ui/primitives";
import { Stars } from "@/components/challenges/ChallengePlay";
import { KindIcon } from "@/components/lab/LabEditor";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "challenges" });
  return { title: t("seoTitle"), description: t("subtitle"), alternates: alternatesFor(locale, "/challenges") };
}

const LEVEL_TONE: Record<Level, string> = {
  beginner: "bg-success-fill text-success",
  intermediate: "bg-concept-fill text-concept",
  senior: "bg-warning-fill text-warning",
  lead: "bg-primary-soft text-primary",
  architect: "bg-failure-fill text-failure",
};

export default async function ChallengesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ level?: string }>;
}) {
  const { locale } = await params;
  const requested = (await searchParams).level;
  const level = (LEVELS as readonly string[]).includes(requested ?? "") ? (requested as Level) : null;
  const shown = level ? CHALLENGES.filter((c) => c.level === level) : CHALLENGES;
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  const session = await auth();

  const list = (stars: Record<string, number>, playable: boolean) => (
    <ol className="grid gap-4 md:grid-cols-2">
      {shown.map((c) => {
        const s = stars[c.id] ?? 0;
        const icons = [...new Set(c.start.nodes.map((n) => n.kind))].slice(0, 4);
        return (
          <li key={c.id}>
            <Card className="flex h-full flex-col overflow-hidden">
              <div className="relative flex h-28 items-center justify-center gap-1 bg-stage">
                {icons.map((k) => (
                  <KindIcon key={k} kind={k} className="h-20 w-20" />
                ))}
                <span className="absolute start-3 top-3 flex items-center gap-1.5">
                  <span className="rounded-lg bg-surface/90 px-2 py-0.5 font-mono text-xs font-semibold text-fg">#{c.number}</span>
                  <span className={cn("rounded-lg px-2 py-0.5 text-xs font-semibold", LEVEL_TONE[c.level])}>
                    {t(`challenges.levels.${c.level}`)}
                  </span>
                </span>
                <span className="absolute end-3 top-3 rounded-lg bg-surface/90 px-2 py-1">
                  <Stars n={s} />
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-display text-lg font-bold text-fg">{tx(c.title, locale)}</h2>
                <p className="mt-1.5 flex-1 text-sm leading-6 text-muted">{tx(c.story, locale)}</p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-muted">
                    {t("challenges.stars", { n: s })} · {c.xp[2]} XP
                  </span>
                  {playable && (
                    <Link href={`/challenges/${c.id}`} className={buttonStyles({ variant: s ? "outline" : "primary", size: "sm" })}>
                      {s ? t("challenges.again") : t("challenges.start")}
                    </Link>
                  )}
                </div>
              </div>
            </Card>
          </li>
        );
      })}
    </ol>
  );

  const picker = (stars: Record<string, number>) => (
    <nav aria-label={t("challenges.chooseLevel")} className="mt-8">
      <p className="text-sm font-semibold text-fg">{t("challenges.chooseLevel")}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {[null, ...LEVELS].map((lv) => {
          const items = lv ? CHALLENGES.filter((c) => c.level === lv) : CHALLENGES;
          const got = items.reduce((n, c) => n + (stars[c.id] ?? 0), 0);
          const active = lv === level;
          return (
            <li key={lv ?? "all"}>
              <Link
                href={lv ? `/challenges?level=${lv}` : "/challenges"}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors",
                  active ? "border-transparent bg-primary-fill text-primary-on" : "border-line bg-surface text-fg hover:border-line-strong",
                )}
              >
                {lv ? t(`challenges.levels.${lv}`) : t("challenges.allLevels")}
                <span className={cn("font-mono text-xs", active ? "text-primary-on" : "text-muted")}>
                  {got}/{items.length * 3}★
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {level && <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">{t(`challenges.levelBlurb.${level}`)}</p>}
    </nav>
  );

  if (!session?.user) {
    return (
      <div className="bg-app min-h-dvh">
        <TopBar />
        <MembersGate
          title={t("gate.challengesTitle")}
          body={t("gate.challengesBody")}
          cta={t("gate.cta")}
          callbackUrl={`/${locale}/challenges`}
          preview={<div className="max-h-[520px] overflow-hidden opacity-80">{list({}, false)}</div>}
        />
      </div>
    );
  }

  const [results, me, board] = await Promise.all([getChallengeResults(session.user.id), getUser(session.user.id), leaderboard(10)]);
  const stars = Object.fromEntries(results.map((r) => [r.challenge_id, r.stars]));

  return (
    <div className="bg-app min-h-dvh">
      <TopBar />
      <main id="main" className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:px-6 lg:grid-cols-[1fr_320px]">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-fg">{t("challenges.title")}</h1>
          <p className="mt-2 max-w-2xl text-lg leading-8 text-muted">{t("challenges.subtitle")}</p>
          {picker(stars)}
          <div className="mt-6">{list(stars, true)}</div>
        </div>
        <aside className="space-y-4">
          <Card className="p-5">
            <p className="text-xs font-semibold text-muted">{t("challenges.yourXp")}</p>
            <p className="font-display mt-1 text-4xl font-bold text-primary">{me?.xp ?? 0}</p>
          </Card>
          <Card className="p-5">
            <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-fg">
              <Trophy className="h-4 w-4 text-[var(--mat-network)]" aria-hidden />
              {t("challenges.leaderboard")}
            </h2>
            {board.length === 0 && <p className="mt-3 text-sm text-muted">{t("challenges.emptyBoard")}</p>}
            <ol className="mt-3 space-y-2">
              {board.map((u, i) => (
                <li key={i} className={cn("flex items-center gap-3 rounded-xl p-1.5", u.name === me?.name && "bg-primary-soft")}>
                  <span className="w-5 text-center font-mono text-xs text-muted">{i + 1}</span>
                  <Avatar name={u.name} image={u.image} className="h-7 w-7 text-[11px]" />
                  <span className="min-w-0 flex-1 truncate text-sm text-fg">{u.name ?? t("challenges.anonymous")}</span>
                  <span className="font-mono text-xs font-semibold text-fg">{u.xp}</span>
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </main>
    </div>
  );
}
