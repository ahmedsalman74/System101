import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { auth } from "@/auth";
import { lessons, t as tx } from "@/content";
import { CHALLENGES } from "@/lab/challenges";
import { getChallengeResults, getProgress, getUser, listDesigns } from "@/server/db";
import { signOutAction } from "@/server/actions";
import { Link } from "@/i18n/navigation";
import { TopBar } from "@/components/layout/TopBar";
import { Avatar } from "@/components/auth/UserMenu";
import { Stars } from "@/components/challenges/ChallengePlay";
import { buttonStyles, Card } from "@/components/ui/primitives";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getTranslations({ locale, namespace: "account" }))("title") };
}

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await auth();
  if (!session?.user) redirect(`/${locale}/signin?callbackUrl=/${locale}/account`);
  const t = await getTranslations({ locale });
  const uid = session.user.id;
  const [user, progress, resultRows, designs] = await Promise.all([getUser(uid), getProgress(uid), getChallengeResults(uid), listDesigns(uid)]);
  const xp = user?.xp ?? 0;
  const level = Math.floor(xp / 250) + 1;
  const done = progress.filter((p) => p.completed).length;
  const results = Object.fromEntries(resultRows.map((r) => [r.challenge_id, r.stars]));
  const totalStars = Object.values(results).reduce((a, b) => a + b, 0);

  return (
    <div className="bg-app min-h-dvh">
      <TopBar />
      <main id="main" className="mx-auto max-w-5xl space-y-6 px-4 py-10 md:px-6">
        <Card className="flex flex-wrap items-center gap-5 p-6">
          <Avatar name={user?.name ?? session.user.name} image={user?.image ?? session.user.image} className="h-16 w-16 text-xl" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-bold text-fg">{user?.name ?? session.user.name}</h1>
            <p className="text-sm text-muted">{user?.email ?? session.user.email}</p>
          </div>
          <div className="text-end">
            <p className="text-xs font-semibold text-muted">{t("account.level", { n: level })}</p>
            <p className="font-display text-3xl font-bold text-primary">{xp} XP</p>
            <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-primary" style={{ width: `${((xp % 250) / 250) * 100}%` }} />
            </div>
          </div>
          <form action={signOutAction}>
            <input type="hidden" name="redirectTo" value={`/${locale}`} />
            <button type="submit" className={buttonStyles({ variant: "outline", size: "sm" })}>
              <LogOut className="h-4 w-4" aria-hidden />
              {t("nav.signOut")}
            </button>
          </form>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-6">
            <h2 className="font-display font-semibold text-fg">
              {t("account.lessons")} <span className="font-mono text-muted">{done}/{lessons.length}</span>
            </h2>
            <ul className="mt-3 space-y-1.5">
              {lessons.map((l) => {
                const p = progress.find((x) => x.slug === l.slug);
                return (
                  <li key={l.slug} className="flex items-center gap-2 text-sm">
                    <span className={`h-2 w-2 rounded-full ${p?.completed ? "bg-success" : p ? "bg-primary" : "bg-line-strong"}`} aria-hidden />
                    <Link href={`/learn/${l.slug}`} className="text-fg hover:text-primary">
                      {tx(l.title, locale)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
          <div className="space-y-6">
            <Card className="p-6">
              <h2 className="font-display font-semibold text-fg">
                {t("account.challenges")} <span className="font-mono text-muted">{totalStars}/{CHALLENGES.length * 3}</span>
              </h2>
              <ul className="mt-3 space-y-2">
                {CHALLENGES.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 text-sm">
                    <Link href={`/challenges/${c.id}`} className="text-fg hover:text-primary">
                      {tx(c.title, locale)}
                    </Link>
                    <Stars n={results[c.id] ?? 0} />
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-6">
              <h2 className="font-display font-semibold text-fg">{t("account.designs")}</h2>
              {designs.length === 0 ? (
                <p className="mt-2 text-sm text-muted">{t("account.noDesigns")}</p>
              ) : (
                <ul className="mt-3 space-y-1.5">
                  {designs.map((d) => (
                    <li key={d.id} className="flex items-center justify-between text-sm">
                      <Link href={`/lab?design=${d.id}`} className="text-fg hover:text-primary">
                        {d.name}
                      </Link>
                      <span className="text-xs text-muted">{d.updated_at.slice(0, 10)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/lab" className={buttonStyles({ variant: "primary", size: "sm", className: "mt-4" })}>
                {t("account.openLab")}
              </Link>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
