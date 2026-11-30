"use client";

import { useCallback, useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import { PanelLeftClose, PanelLeftOpen, Menu, X } from "lucide-react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { getLesson, lessonNeighbours, orderedLessons, t as tx } from "@/content";
import { localeDir } from "@/i18n/routing";
import { useRouter } from "@/i18n/navigation";
import { useProgress } from "@/store/progress";
import { useUi } from "@/store/ui";
import { isTypingTarget, useMediaQuery } from "@/lib/hooks";
import { TopBar } from "@/components/layout/TopBar";
import { Button } from "@/components/ui/primitives";
import { CourseExplorer } from "./CourseExplorer";
import { GuidePanel, Legend, LessonTitle, Metrics, Outcomes, Player, Stage } from "./parts";

function readStepFromUrl(max: number): number | null {
  const raw = new URLSearchParams(window.location.search).get("step");
  const n = raw ? parseInt(raw, 10) : NaN;
  return Number.isFinite(n) ? Math.min(Math.max(n - 1, 0), max - 1) : null;
}

function Handle() {
  return (
    <PanelResizeHandle
      className="group relative w-3 shrink-0 cursor-col-resize outline-none"
      aria-label="Resize panels"
      aria-valuenow={50}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span className="absolute inset-y-6 start-1/2 w-px -translate-x-1/2 bg-transparent transition-colors group-hover:bg-line-strong group-data-[resize-handle-state=drag]:bg-primary" />
    </PanelResizeHandle>
  );
}

export function LessonWorkspace({ slug }: { slug: string }) {
  const lesson = getLesson(slug)!;
  const locale = useLocale();
  const dir = localeDir(locale);
  const t = useTranslations();
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 1024px)", true);

  const [stepIndex, setStepIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [focusMode, setFocusMode] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const visit = useProgress((s) => s.visit);
  const complete = useProgress((s) => s.complete);
  const speed = useProgress((s) => s.speed);
  const lp = useProgress((s) => s.lessons[slug]);

  const total = lesson.steps.length;
  const step = lesson.steps[stepIndex];
  const { index, next } = lessonNeighbours(slug);

  // Initial step: ?step=N wins, otherwise resume where the learner left off.
  // Nothing is written back to the URL until this has run (`ready`), so a
  // language switch or Strict Mode re-run can't overwrite ?step with step 1.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const fromUrl = readStepFromUrl(total);
    if (fromUrl !== null) {
      setStepIndex(fromUrl);
      setReady(true);
      return;
    }
    const resume = () => {
      const last = useProgress.getState().lessons[slug]?.last;
      if (last != null) setStepIndex(Math.min(last, total - 1));
      setReady(true);
    };
    if (useProgress.persist.hasHydrated()) resume();
    else return useProgress.persist.onFinishHydration(resume);
  }, [slug, total]);

  // Keep URL + progress in sync with the current step.
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    url.searchParams.set("step", String(stepIndex + 1));
    window.history.replaceState(window.history.state, "", url);
    visit(slug, stepIndex);
  }, [ready, slug, stepIndex, visit]);

  const goTo = useCallback(
    (i: number) => {
      setStepIndex(Math.min(Math.max(i, 0), total - 1));
      setPaused(false);
    },
    [total],
  );

  const finish = useCallback(() => {
    complete(slug);
    if (next) {
      toast.success(t("lesson.completedToast"), {
        description: t("lesson.completedNext", { title: tx(next.title, locale) }),
      });
      router.push(`/learn/${next.slug}`);
    } else {
      toast.success(t("lesson.completedToast"), { description: t("lesson.allDone") });
    }
  }, [complete, slug, next, t, locale, router]);

  const onNext = useCallback(() => {
    if (stepIndex === total - 1) finish();
    else goTo(stepIndex + 1);
  }, [stepIndex, total, finish, goTo]);
  const onBack = useCallback(() => goTo(stepIndex - 1), [stepIndex, goTo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e) || useUi.getState().commandOpen) return;
      const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
      const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
      if (e.key === forward) {
        e.preventDefault();
        if (stepIndex < total - 1) goTo(stepIndex + 1);
      } else if (e.key === backward) {
        e.preventDefault();
        goTo(stepIndex - 1);
      } else if (e.key === "r" || e.key === "R") {
        setReplayKey((k) => k + 1);
        setPaused(false);
      } else if (e.key === " ") {
        if ((e.target as HTMLElement).closest("button, a")) return;
        e.preventDefault();
        setPaused((p) => !p);
      } else if ((e.key === "f" || e.key === "F") && isDesktop) {
        setFocusMode((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dir, stepIndex, total, goTo, isDesktop]);

  const reached = Math.max(lp?.reached ?? 0, stepIndex);
  const nextLabel = stepIndex < total - 1 ? tx(lesson.steps[stepIndex + 1].label, locale) : undefined;

  const replay = () => {
    setReplayKey((k) => k + 1);
    setPaused(false);
  };
  const player = (
    <Player
      lesson={lesson}
      stepIndex={stepIndex}
      reached={reached}
      paused={paused}
      onSelect={goTo}
      onBack={onBack}
      onNext={() => goTo(stepIndex + 1)}
      onReplay={replay}
      onTogglePause={() => setPaused((p) => !p)}
      focusMode={focusMode}
      onToggleFocus={isDesktop ? () => setFocusMode((f) => !f) : undefined}
      dir={dir}
    />
  );
  const guide = (
    <GuidePanel
      lesson={lesson}
      step={step}
      stepIndex={stepIndex}
      onBack={onBack}
      onNext={onNext}
      isLast={stepIndex === total - 1}
      nextLabel={nextLabel}
      dir={dir}
      className={isDesktop ? "flex-1" : undefined}
    />
  );
  const outcomes = <Outcomes lesson={lesson} reachedFraction={(reached + 1) / total} completed={!!lp?.completed} />;
  const title = <LessonTitle lesson={lesson} index={index} total={orderedLessons.length} />;

  /* ------------------------------------------------------------ mobile */
  if (!isDesktop) {
    return (
      <div className="bg-app min-h-dvh">
        <Dialog.Root open={sheetOpen} onOpenChange={setSheetOpen}>
          <TopBar
            className="sticky top-0 z-30"
            start={
              <Dialog.Trigger asChild>
                <Button variant="ghost" size="icon" aria-label={t("nav.openExplorer")}>
                  <Menu className="h-5 w-5" aria-hidden />
                </Button>
              </Dialog.Trigger>
            }
          />
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
            <Dialog.Content
              dir={dir}
              className="fixed inset-y-0 start-0 z-50 flex w-[86vw] max-w-sm flex-col border-e border-line bg-surface shadow-float"
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-4">
                <Dialog.Title className="font-display text-sm font-semibold">{t("nav.explorer")}</Dialog.Title>
                <Dialog.Close asChild>
                  <Button variant="ghost" size="icon" aria-label="Close">
                    <X className="h-5 w-5" aria-hidden />
                  </Button>
                </Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">{t("nav.explorer")}</Dialog.Description>
              <div className="min-h-0 flex-1">
                <CourseExplorer currentSlug={slug} onNavigate={() => setSheetOpen(false)} />
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <main id="content" className="mx-auto flex max-w-3xl flex-col gap-3 px-4 pb-10 pt-5">
          {title}
          <Stage lesson={lesson} step={step} stepIndex={stepIndex} paused={paused} speed={speed} replayKey={replayKey} className="aspect-[4/3] w-full" />
          <Metrics lesson={lesson} step={step} scrollable className="-mx-1 px-1 pb-1" />
          {player}
          {guide}
          {outcomes}
        </main>
      </div>
    );
  }

  /* ----------------------------------------------------------- desktop */
  const showExplorer = explorerOpen && !focusMode;
  const sidePanels = {
    explorer: showExplorer ? (
      <Panel key="explorer" id="explorer" order={dir === "rtl" ? 3 : 1} defaultSize={18} minSize={14} maxSize={26}>
        <div dir={dir} className="h-full overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-card">
          <CourseExplorer currentSlug={slug} />
        </div>
      </Panel>
    ) : null,
    center: (
      <Panel key="center" id="center" order={2} minSize={40}>
        <Stage
          lesson={lesson}
          step={step}
          stepIndex={stepIndex}
          paused={paused}
          speed={speed}
          replayKey={replayKey}
          className="h-full"
          canvasClassName="absolute inset-x-4 top-[128px] h-[calc(100%-218px)] w-[calc(100%-32px)]"
        >
          <div dir={dir} className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="pointer-events-auto max-w-[46%] rounded-2xl border border-line bg-surface/90 px-4 py-3 shadow-card backdrop-blur">
                {title}
              </div>
              <Metrics lesson={lesson} step={step} className="pointer-events-auto max-w-[52%] justify-end" />
            </div>
            <div className="flex flex-col items-center gap-3">
              <Legend lesson={lesson} className="pointer-events-auto self-start rounded-full bg-surface/80 px-3 py-1.5 backdrop-blur" />
              <div className="pointer-events-auto w-full max-w-[660px]">{player}</div>
            </div>
          </div>
        </Stage>
      </Panel>
    ),
    right: !focusMode ? (
      <Panel key="right" id="right" order={dir === "rtl" ? 1 : 3} defaultSize={28} minSize={22} maxSize={38}>
        <div dir={dir} className="flex h-full min-h-0 flex-col gap-3">
          {guide}
          {outcomes}
        </div>
      </Panel>
    ) : null,
  };
  // The panel group is always laid out LTR; for Arabic we mirror by swapping panel order.
  const ordered =
    dir === "rtl"
      ? [sidePanels.right, sidePanels.right && <Handle key="h1" />, sidePanels.center, sidePanels.explorer && <Handle key="h2" />, sidePanels.explorer]
      : [sidePanels.explorer, sidePanels.explorer && <Handle key="h1" />, sidePanels.center, sidePanels.right && <Handle key="h2" />, sidePanels.right];

  return (
    <div className="bg-app flex h-dvh flex-col">
      <TopBar
        start={
          <Button
            variant="ghost"
            size="icon"
            onClick={() => (focusMode ? setFocusMode(false) : setExplorerOpen((o) => !o))}
            aria-label={t("nav.explorer")}
            aria-pressed={showExplorer}
            title={t("nav.explorer")}
          >
            {showExplorer ? (
              <PanelLeftClose className="h-5 w-5 rtl:-scale-x-100" aria-hidden />
            ) : (
              <PanelLeftOpen className="h-5 w-5 rtl:-scale-x-100" aria-hidden />
            )}
          </Button>
        }
      />
      <main id="content" className="min-h-0 flex-1 px-3 pb-3">
        <PanelGroup
          direction="horizontal"
          dir="ltr"
          autoSaveId={`system101-layout-${showExplorer ? "e" : ""}${focusMode ? "f" : ""}`}
          className="h-full"
        >
          {ordered}
        </PanelGroup>
      </main>
    </div>
  );
}
