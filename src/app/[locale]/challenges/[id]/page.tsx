import type { Metadata } from "next";
import { alternatesFor } from "@/lib/site";
import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { auth } from "@/auth";
import { t as tx } from "@/content";
import { getChallenge } from "@/lab/challenges";
import { getChallengeResults } from "@/server/db";
import { TopBar } from "@/components/layout/TopBar";
import { ChallengePlay } from "@/components/challenges/ChallengePlay";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const c = getChallenge(id);
  return c ? { title: tx(c.title, locale), description: tx(c.story, locale), alternates: alternatesFor(locale, `/challenges/${id}`) } : {};
}

export default async function ChallengePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!getChallenge(id)) notFound();
  const session = await auth();
  if (!session?.user) redirect(`/${locale}/signin?callbackUrl=${encodeURIComponent(`/${locale}/challenges/${id}`)}`);
  const best = (await getChallengeResults(session.user.id)).find((r) => r.challenge_id === id)?.stars ?? 0;

  return (
    <div className="bg-app flex min-h-dvh flex-col lg:h-dvh">
      <TopBar />
      <main id="main" className="flex min-h-0 flex-1 flex-col px-3 pb-3">
        <ChallengePlay challengeId={id} bestStars={best} />
      </main>
    </div>
  );
}
