import type { Metadata } from "next";
import { alternatesFor } from "@/lib/site";
import { setRequestLocale } from "next-intl/server";
import { TopBar } from "@/components/layout/TopBar";
import { Card } from "@/components/ui/primitives";

const CONTENT = {
  en: {
    title: "Privacy policy",
    updated: "Last updated: 30 November 2026",
    sections: [
      ["What we collect", "If you sign in with Google we receive your name, email address and profile picture. We store them with your learning progress, the designs you save in the Design Lab and your challenge results. If you don't sign in, your progress stays in your own browser and is never sent to us."],
      ["Why", "Only to run System101: show your progress and XP, keep your designs, and put your name and picture on the challenge leaderboard."],
      ["Cookies and storage", "We use one sign-in cookie to keep you logged in and your browser's local storage for progress, theme and language. To show how many people are online, your browser keeps a random anonymous ID and pings us once a minute while the site is open; it isn't linked to your account. No advertising or tracking cookies."],
      ["Sharing", "We don't sell or share your data. It is stored on Cloudflare (hosting and database) and sign-in is handled by Google."],
      ["Your choices", "You can sign out at any time. To have your account and data deleted, open an issue at github.com/ahmedsalman74/System101 and we'll remove it."],
    ],
  },
  ar: {
    title: "سياسة الخصوصية",
    updated: "آخر تحديث: 30 نوفمبر 2026",
    sections: [
      ["بنجمع إيه", "لو سجّلت دخول بـ Google بنستلم اسمك وإيميلك وصورتك. وبنحفظهم مع تقدّمك في الدروس، والتصميمات اللي بتحفظها في الـ Design Lab، ونتايجك في التحديات. لو مسجّلتش دخول، تقدّمك بيفضل في المتصفح بتاعك ومبيتبعتش لنا خالص."],
      ["ليه", "بس علشان نشغّل System101: نعرض تقدّمك والـ XP، نحفظ تصميماتك، ونحط اسمك وصورتك في الـ Leaderboard بتاع التحديات."],
      ["الكوكيز والتخزين", "بنستخدم Cookie واحدة لتسجيل الدخول، والـ Local storage بتاع المتصفح للتقدّم والثيم واللغة. وعلشان نعرض عدد الموجودين أونلاين، المتصفح بيحتفظ بـ ID عشوائي مجهول وبيبعتلنا Ping مرة كل دقيقة وانت فاتح الموقع؛ ومش مربوط بحسابك. مفيش كوكيز إعلانات أو تتبّع."],
      ["المشاركة", "مبنبيعش ولا بنشارك بياناتك. البيانات متخزّنة على Cloudflare (الاستضافة والداتابيز)، وتسجيل الدخول بيتم عن طريق Google."],
      ["اختياراتك", "تقدر تعمل تسجيل خروج في أي وقت. لو عايز حسابك وبياناتك يتمسحوا، افتح Issue على github.com/ahmedsalman74/System101 وهنمسحها."],
    ],
  },
} as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: CONTENT[locale === "ar" ? "ar" : "en"].title, alternates: alternatesFor(locale, "/privacy") };
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const c = CONTENT[locale === "ar" ? "ar" : "en"];
  return (
    <div className="bg-app min-h-dvh">
      <TopBar />
      <main id="main" className="mx-auto max-w-3xl px-4 py-12">
        <Card className="p-7 md:p-10">
          <h1 className="font-display text-3xl font-bold tracking-tight text-fg">{c.title}</h1>
          <p className="mt-2 text-sm text-muted">{c.updated}</p>
          <div className="mt-8 space-y-6">
            {c.sections.map(([h, body]) => (
              <section key={h}>
                <h2 className="font-display text-lg font-semibold text-fg">{h}</h2>
                <p className="mt-2 leading-7 text-muted">{body}</p>
              </section>
            ))}
          </div>
        </Card>
      </main>
    </div>
  );
}
