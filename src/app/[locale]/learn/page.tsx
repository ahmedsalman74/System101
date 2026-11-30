import { redirect } from "@/i18n/navigation";
import { orderedLessons } from "@/content";

export default async function LearnIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect({ href: `/learn/${orderedLessons[0].slug}`, locale });
}
