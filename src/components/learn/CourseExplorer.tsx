"use client";

import { Check, Lock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getLesson, isFreeLesson, modules, orderedLessons, t as tx } from "@/content";
import { useSession } from "next-auth/react";
import { useProgress } from "@/store/progress";
import { cn } from "@/lib/utils";

/** Circular progress ring. */
function Ring({ value, total }: { value: number; total: number }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  const frac = total ? value / total : 0;
  return (
    <svg viewBox="0 0 44 44" className="h-11 w-11 shrink-0 -rotate-90" aria-hidden>
      <circle cx="22" cy="22" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
      <circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${c * frac} ${c}`}
        style={{ transition: "stroke-dasharray 500ms ease" }}
      />
    </svg>
  );
}

export function CourseExplorer({ currentSlug, onNavigate }: { currentSlug?: string; onNavigate?: () => void }) {
  const locale = useLocale();
  const t = useTranslations("lesson");
  const tn = useTranslations("nav");
  const progress = useProgress((s) => s.lessons);
  const { status } = useSession();
  const signedOut = status === "unauthenticated";
  const done = orderedLessons.filter((l) => progress[l.slug]?.completed).length;
  const total = orderedLessons.length;

  return (
    <nav aria-label={tn("explorer")} className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-line p-4">
        <Ring value={done} total={total} />
        <div>
          <p className="font-display text-sm font-semibold text-fg">{tn("explorer")}</p>
          <p className="text-xs text-muted" role="status">
            {t("progress", { done, total })}
          </p>
        </div>
      </div>

      <ol className="flex-1 space-y-4 overflow-y-auto p-3">
        {modules.map((m) => {
          const locked = m.lessons.length === 0;
          return (
            <li key={m.id}>
              <div className="flex items-center gap-2 px-2 pb-1.5">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-md font-mono text-[11px] font-semibold",
                    locked ? "bg-surface-2 text-muted" : "bg-primary-soft text-primary",
                  )}
                >
                  {locked ? <Lock className="h-3 w-3" aria-hidden /> : m.number}
                </span>
                <span className={cn("text-[13px] font-semibold", locked ? "text-muted" : "text-fg")}>{tx(m.title, locale)}</span>
                {locked && (
                  <span className="ms-auto rounded-md bg-surface-2 px-1.5 py-px text-[10px] font-semibold text-muted">{t("locked")}</span>
                )}
              </div>
              {locked && m.planned && <p className="px-10 text-xs leading-relaxed text-muted">{tx(m.planned, locale)}</p>}
              {!locked && (
                <ol className="space-y-0.5">
                  {m.lessons.map((slug) => {
                    const lesson = getLesson(slug)!;
                    const active = slug === currentSlug;
                    const completed = progress[slug]?.completed;
                    const lockedLesson = signedOut && !isFreeLesson(slug);
                    return (
                      <li key={slug}>
                        <Link
                          href={`/learn/${slug}`}
                          onClick={onNavigate}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors duration-150",
                            active ? "bg-primary-fill font-semibold text-primary-on" : "text-fg hover:bg-surface-2",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                              completed
                                ? active
                                  ? "bg-primary-on text-primary-fill"
                                  : "bg-success text-surface"
                                : active
                                  ? "border-2 border-primary-on/70"
                                  : "border-2 border-line-strong",
                            )}
                            aria-hidden
                          >
                            {completed && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                          <span className="truncate">{tx(lesson.title, locale)}</span>
                          <span className={cn("ms-auto shrink-0 font-mono text-[11px]", active ? "text-primary-on" : "text-muted")}>
                            {lockedLesson ? <Lock className="inline h-3.5 w-3.5" aria-label={t("locked")} /> : `${lesson.minutes}′`}
                          </span>
                          {completed && <span className="sr-only">({t("completed")})</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
