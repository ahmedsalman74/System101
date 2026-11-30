import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { buttonStyles, Card } from "@/components/ui/primitives";

/** Shown instead of members-only content when signed out. */
export function MembersGate({
  title, body, cta, callbackUrl, secondary, preview,
}: {
  title: string;
  body: string;
  cta: string;
  callbackUrl: string;
  secondary?: { href: string; label: string };
  preview?: ReactNode;
}) {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
      <Card className="p-7 md:p-9">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Lock className="h-5 w-5" aria-hidden />
        </span>
        <h1 className="font-display mt-5 text-3xl font-bold tracking-tight text-fg">{title}</h1>
        <p className="mt-3 text-lg leading-8 text-muted">{body}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href={`/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={buttonStyles({ variant: "primary", size: "lg" })}>
            {cta}
          </Link>
          {secondary && (
            <Link href={secondary.href} className={buttonStyles({ variant: "outline", size: "lg" })}>
              {secondary.label}
            </Link>
          )}
        </div>
      </Card>
      {preview && <div aria-hidden className="pointer-events-none select-none">{preview}</div>}
    </div>
  );
}
