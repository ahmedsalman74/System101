import type { Metadata } from "next";
import { alternatesFor } from "@/lib/site";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { auth } from "@/auth";
import { t as tx } from "@/content";
import { parseDesign } from "@/lab/build";
import { cleanPalette } from "@/lab/library";
import { TEMPLATES } from "@/lab/templates";
import { getDesign, listDesigns, getLabPalette } from "@/server/db";
import { TopBar } from "@/components/layout/TopBar";
import { MembersGate } from "@/components/auth/MembersGate";
import { LabApp } from "@/components/lab/LabApp";
import { LabPreview } from "@/components/lab/LabPreview";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "lab" });
  return { title: t("title"), description: t("seoDescription"), alternates: alternatesFor(locale, "/lab") };
}

export default async function LabPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ design?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await auth();
  const t = await getTranslations({ locale });

  if (!session?.user) {
    return (
      <div className="bg-app min-h-dvh">
        <TopBar />
        <MembersGate title={t("gate.labTitle")} body={t("gate.labBody")} cta={t("gate.cta")} callbackUrl={`/${locale}/lab`} preview={<LabPreview />} />
      </div>
    );
  }

  const { design: designId } = await searchParams;
  const saved = designId ? await getDesign(session.user.id, designId) : undefined;
  const parsed = saved ? parseDesign(JSON.parse(saved.data)) : null;
  const template = TEMPLATES.find((x) => x.id === "web-app")!;
  const initial = parsed ? { ...parsed, name: saved!.name } : { ...template.design, name: tx(template.name, locale) };

  return (
    <div className="bg-app flex min-h-dvh flex-col lg:h-dvh">
      <TopBar />
      <main id="main" className="flex min-h-0 flex-1 flex-col px-3 pb-3">
        <p className="mb-2 rounded-xl bg-warning-fill px-3 py-2 text-xs text-warning lg:hidden">{t("lab.mobileNote")}</p>
        <LabApp
          initial={initial}
          initialId={parsed ? designId! : null}
          designs={await listDesigns(session.user.id)}
          menu={cleanPalette(await getLabPalette(session.user.id).catch(() => null))}
        />
      </main>
    </div>
  );
}
