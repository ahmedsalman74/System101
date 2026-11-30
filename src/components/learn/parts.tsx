"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Expand, Lightbulb, Pause, Play, RotateCcw, Shrink, Signal,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { FlowKind, Lesson, Step, StepTag } from "@/content/types";
import { getModule, t as tx } from "@/content";
import { IsoCanvas, FLOW_COLOR } from "@/components/iso/IsoCanvas";
import { Badge, Button, Card, Kbd, type BadgeTone } from "@/components/ui/primitives";
import { RichText } from "@/components/ui/RichText";
import { cn } from "@/lib/utils";

export const TAG_TONE: Record<StepTag, BadgeTone> = {
  problem: "failure",
  failure: "failure",
  concept: "concept",
  insight: "primary",
  solution: "success",
  tradeoff: "warning",
};

/* ---------------------------------------------------------------- title */

export function LessonTitle({ lesson, index, total, className }: { lesson: Lesson; index: number; total: number; className?: string }) {
  const locale = useLocale();
  const t = useTranslations("lesson");
  const mod = getModule(lesson.module)!;
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-xs font-medium text-muted">
        <span className="font-mono text-primary">{mod.number}</span> {tx(mod.title, locale)}
        <span className="mx-1.5 text-line-strong" aria-hidden>•</span>
        {t("lessonOf", { n: index + 1, total })}
      </p>
      <h1 className="font-display mt-1 text-xl font-bold tracking-tight text-fg xl:text-[26px]">{tx(lesson.title, locale)}</h1>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Badge>
          <Clock className="h-3.5 w-3.5 text-muted" aria-hidden />
          {t("minutes", { n: lesson.minutes })}
        </Badge>
        <Badge>
          <Signal className="h-3.5 w-3.5 text-muted" aria-hidden />
          {t(`levels.${lesson.level}`)}
        </Badge>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- player */

export function Player({
  lesson, stepIndex, reached, paused, onSelect, onBack, onNext, onReplay, onTogglePause, focusMode, onToggleFocus, dir, className,
}: {
  lesson: Lesson;
  stepIndex: number;
  reached: number;
  paused: boolean;
  onSelect: (i: number) => void;
  onBack: () => void;
  onNext: () => void;
  onReplay: () => void;
  onTogglePause: () => void;
  focusMode?: boolean;
  onToggleFocus?: () => void;
  dir: "ltr" | "rtl";
  className?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("lesson");
  const n = lesson.steps.length;
  const Prev = dir === "rtl" ? ChevronRight : ChevronLeft;
  const Next = dir === "rtl" ? ChevronLeft : ChevronRight;
  const iconBtn =
    "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg transition-colors duration-150 hover:bg-surface-2 disabled:cursor-default disabled:opacity-40";

  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-full border border-line bg-surface/95 p-1.5 shadow-float backdrop-blur",
        className,
      )}
    >
      <button type="button" className={iconBtn} onClick={onBack} disabled={stepIndex === 0} aria-label={t("back")} title={t("back")}>
        <Prev className="h-5 w-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={onTogglePause}
        aria-label={paused ? t("play") : t("pause")}
        title={paused ? t("play") : t("pause")}
        aria-pressed={paused}
        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary-fill text-primary-on transition-transform duration-150 active:scale-95"
      >
        {paused ? <Play className="h-4.5 w-4.5" aria-hidden /> : <Pause className="h-4.5 w-4.5" aria-hidden />}
      </button>
      <button
        type="button"
        className={iconBtn}
        onClick={onNext}
        disabled={stepIndex === n - 1}
        aria-label={t("next")}
        title={t("next")}
      >
        <Next className="h-5 w-5" aria-hidden />
      </button>

      <ol className="mx-2 flex min-w-0 flex-1 items-center gap-1" aria-label={t("inThisLesson")}>
        {lesson.steps.map((s, i) => (
          <li key={s.id} className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={i === stepIndex ? "step" : undefined}
              aria-label={`${i + 1}. ${tx(s.label, locale)}`}
              title={`${i + 1}. ${tx(s.label, locale)}`}
              className="group flex h-8 w-full cursor-pointer items-center"
            >
              <span
                className={cn(
                  "h-2 w-full rounded-full transition-[background-color,height] duration-200",
                  i === stepIndex
                    ? "h-2.5 bg-primary"
                    : i <= reached
                      ? "bg-[color-mix(in_oklab,var(--primary)_45%,var(--line))] group-hover:bg-primary/70"
                      : "bg-line group-hover:bg-line-strong",
                )}
              />
            </button>
          </li>
        ))}
      </ol>

      <span className="shrink-0 px-1 font-mono text-xs font-medium tabular-nums text-muted" aria-live="polite" dir="ltr">
        {stepIndex + 1}/{n}
      </span>
      <button type="button" className={iconBtn} onClick={onReplay} aria-label={t("replay")} title={t("replay")}>
        <RotateCcw className="h-4 w-4" aria-hidden />
      </button>
      {onToggleFocus && (
        <button
          type="button"
          className={iconBtn}
          onClick={onToggleFocus}
          aria-label={focusMode ? t("exitFocus") : t("focus")}
          title={focusMode ? t("exitFocus") : t("focus")}
          aria-pressed={focusMode}
        >
          {focusMode ? <Shrink className="h-4 w-4" aria-hidden /> : <Expand className="h-4 w-4" aria-hidden />}
        </button>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- stage */

export function Metrics({ lesson, step, className, scrollable = false }: { lesson: Lesson; step: Step; className?: string; scrollable?: boolean }) {
  const locale = useLocale();
  if (!lesson.metrics) return null;
  const list = (
    <dl className={cn("flex gap-2", scrollable ? "w-max flex-nowrap" : "flex-wrap", !scrollable && className)}>
      {lesson.metrics.map((m) => {
        const value = step.metrics?.[m.id];
        return (
          <div key={m.id} className="min-w-[76px] rounded-xl border border-line bg-surface/90 px-2.5 py-1.5 shadow-card backdrop-blur">
            <dt className="truncate text-[11px] font-medium text-muted">{tx(m.label, locale)}</dt>
            <dd className="font-mono text-[13px] font-semibold tabular-nums text-fg" dir="ltr">
              {value ?? "—"}
            </dd>
          </div>
        );
      })}
    </dl>
  );
  // A horizontally scrolling row must be reachable by keyboard.
  return scrollable ? (
    <div tabIndex={0} role="region" aria-label={tx(lesson.title, locale)} className={cn("overflow-x-auto", className)}>
      {list}
    </div>
  ) : (
    list
  );
}

export function Legend({ lesson, className }: { lesson: Lesson; className?: string }) {
  const t = useTranslations("lesson");
  const used = Array.from(new Set(lesson.steps.flatMap((s) => (s.flows ?? []).map((f) => f.kind)))) as FlowKind[];
  return (
    <ul className={cn("flex flex-wrap gap-x-3 gap-y-1", className)}>
      {used.map((k) => (
        <li key={k} className="flex items-center gap-1.5 text-xs text-muted">
          <span
            className={cn("inline-block h-2.5 w-2.5", k === "event" ? "rotate-45 rounded-[3px]" : "rounded-full")}
            style={k === "handshake" ? { border: `2px solid ${FLOW_COLOR[k]}` } : { background: FLOW_COLOR[k] }}
            aria-hidden
          />
          {t(`legend.${k}`)}
        </li>
      ))}
    </ul>
  );
}

export function Stage({
  lesson, step, stepIndex, paused, speed, replayKey, className, canvasClassName = "absolute inset-0 h-full w-full", children,
}: {
  lesson: Lesson;
  step: Step;
  stepIndex: number;
  paused: boolean;
  speed: number;
  replayKey: number;
  className?: string;
  /** Where the diagram sits inside the stage (leave room for overlays). */
  canvasClassName?: string;
  children?: React.ReactNode;
}) {
  const locale = useLocale();
  const t = useTranslations("lesson");
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-stage shadow-card",
        className,
      )}
    >
      <IsoCanvas
        lesson={lesson}
        step={step}
        locale={locale}
        paused={paused}
        speed={speed}
        replayKey={replayKey}
        ariaLabel={t("diagramLabel", { title: tx(lesson.title, locale), step: stepIndex + 1 })}
        className={canvasClassName}
      />
      {children}
    </div>
  );
}

/* --------------------------------------------------------------- guide */

export function GuidePanel({
  lesson, step, stepIndex, onBack, onNext, isLast, nextLabel, dir, className,
}: {
  lesson: Lesson;
  step: Step;
  stepIndex: number;
  onBack: () => void;
  onNext: () => void;
  isLast: boolean;
  nextLabel?: string;
  dir: "ltr" | "rtl";
  className?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("lesson");
  const reduce = useReducedMotion();
  const offset = reduce ? 0 : 14;
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;
  const NextIcon = dir === "rtl" ? ArrowLeft : ArrowRight;
  const paragraphs = locale === "ar" ? step.body.ar : step.body.en;

  return (
    <Card className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex-1 overflow-y-auto p-5 md:p-6" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={step.id}
            initial={{ opacity: 0, y: offset }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -offset / 2 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-primary-soft px-1.5 font-mono text-xs font-semibold text-primary">
                {stepIndex + 1}
              </span>
              <Badge tone={TAG_TONE[step.tag]}>{t(`tags.${step.tag}`)}</Badge>
              <span className="ms-auto text-xs text-muted">{t("stepOf", { current: stepIndex + 1, total: lesson.steps.length })}</span>
            </div>
            <h2 className="font-display mt-4 text-[22px] font-bold leading-snug tracking-tight text-fg">{tx(step.title, locale)}</h2>
            <div className="mt-3 space-y-3 text-[15px] leading-7 text-fg/85">
              {paragraphs.map((p, i) => (
                <p key={i}>
                  <RichText text={p} />
                </p>
              ))}
            </div>
            {step.keyIdea && (
              <aside className="mt-5 rounded-2xl bg-primary-soft p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <Lightbulb className="h-4 w-4" aria-hidden />
                  {t("keyIdea")}
                </p>
                <p className="mt-1.5 text-sm leading-6 text-fg">{tx(step.keyIdea, locale)}</p>
              </aside>
            )}
          </motion.article>
        </AnimatePresence>
      </div>
      <div className="border-t border-line p-4">
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={onBack} disabled={stepIndex === 0} aria-label={t("back")} className="h-12 w-12 rounded-xl">
            <BackIcon className="h-5 w-5" aria-hidden />
          </Button>
          <Button variant="primary" size="lg" onClick={onNext} className="min-w-0 flex-1 justify-between rounded-xl">
            <span className="truncate">
              {isLast ? t("complete") : nextLabel ? t("nextTo", { label: nextLabel }) : t("next")}
            </span>
            {isLast ? <Check className="h-5 w-5 shrink-0" aria-hidden /> : <NextIcon className="h-5 w-5 shrink-0" aria-hidden />}
          </Button>
        </div>
        <p className="mt-3 hidden flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-muted xl:flex">
          <span className="inline-flex items-center gap-1" dir="ltr">
            <Kbd>←</Kbd>
            <Kbd>→</Kbd>
          </span>
          {t("hints.step")} · <Kbd>R</Kbd> {t("hints.replay")} · <Kbd>Space</Kbd> {t("hints.pause")} · <Kbd>F</Kbd> {t("hints.focus")}
        </p>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------- outcomes */

export function Outcomes({ lesson, reachedFraction, completed }: { lesson: Lesson; reachedFraction: number; completed: boolean }) {
  const locale = useLocale();
  const t = useTranslations("lesson");
  const ticked = completed ? lesson.outcomes.length : Math.floor(reachedFraction * lesson.outcomes.length);
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-fg">{t("youllLearn")}</h2>
        <span className="font-mono text-xs text-muted" dir="ltr">
          {ticked}/{lesson.outcomes.length}
        </span>
      </div>
      <ul className="mt-3 space-y-2">
        {lesson.outcomes.map((o, i) => {
          const on = i < ticked;
          return (
            <li key={i} className="flex items-start gap-2.5 text-sm leading-6">
              <span
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
                  on ? "bg-success text-surface" : "border border-line-strong",
                )}
                aria-hidden
              >
                {on && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className={on ? "text-fg" : "text-muted"}>{tx(o, locale)}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
