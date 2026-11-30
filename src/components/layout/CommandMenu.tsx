"use client";

import { useEffect } from "react";
import { Command } from "cmdk";
import { BookOpen, CornerDownLeft, Home, Languages, Lock, Play, SunMoon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { modules, getLesson, t as tx } from "@/content";
import { toggleTheme } from "@/lib/theme";
import { useUi } from "@/store/ui";
import { useProgress } from "@/store/progress";
import { useSwitchLocale } from "./Controls";

const itemCls =
  "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-fg aria-selected:bg-surface-2 aria-disabled:cursor-default aria-disabled:opacity-50";

export function CommandMenu() {
  const open = useUi((s) => s.commandOpen);
  const setOpen = useUi((s) => s.setCommandOpen);
  const t = useTranslations("command");
  const tl = useTranslations("lesson");
  const locale = useLocale();
  const router = useRouter();
  const switchLocale = useSwitchLocale();
  const lastLesson = useProgress((s) => s.lastLesson);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!useUi.getState().commandOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label={t("title")}
      overlayClassName="fixed inset-0 z-50 bg-[color-mix(in_oklab,var(--bg)_55%,transparent)] backdrop-blur-[2px]"
      contentClassName="fixed inset-x-4 top-[12vh] z-50 mx-auto max-w-xl overflow-hidden rounded-[var(--radius-card)] border border-line-strong bg-surface shadow-card"
      loop
    >
      <div className="flex items-center gap-2 border-b border-line px-4">
        <Command.Input
          placeholder={t("placeholder")}
          className="h-14 w-full bg-transparent text-base text-fg outline-none placeholder:text-muted"
        />
      </div>
      <Command.List className="max-h-[60vh] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted">{t("empty")}</Command.Empty>

        <Command.Group heading={t("actions")} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted">
          {lastLesson && getLesson(lastLesson) && (
            <Command.Item className={itemCls} onSelect={() => run(() => router.push(`/learn/${lastLesson}`))}>
              <Play className="h-4 w-4 text-primary" aria-hidden />
              {t("resume")} — {tx(getLesson(lastLesson)!.title, locale)}
            </Command.Item>
          )}
          <Command.Item className={itemCls} onSelect={() => run(toggleTheme)} keywords={["theme", "dark", "light", "ثيم"]}>
            <SunMoon className="h-4 w-4 text-muted" aria-hidden />
            {t("toggleTheme")}
          </Command.Item>
          <Command.Item className={itemCls} onSelect={() => run(switchLocale)} keywords={["language", "arabic", "english", "لغة"]}>
            <Languages className="h-4 w-4 text-muted" aria-hidden />
            {t("switchLang")}
          </Command.Item>
          <Command.Item className={itemCls} onSelect={() => run(() => router.push("/"))} keywords={["home"]}>
            <Home className="h-4 w-4 text-muted" aria-hidden />
            {t("goHome")}
          </Command.Item>
        </Command.Group>

        <Command.Group heading={t("lessons")} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted">
          {modules.map((m) =>
            m.lessons.length === 0 ? (
              <Command.Item key={m.id} disabled className={itemCls} value={`${m.title.en} ${m.title.ar}`}>
                <Lock className="h-4 w-4 text-muted" aria-hidden />
                <span className="font-mono text-xs text-muted">{m.number}</span>
                {tx(m.title, locale)}
                <span className="ms-auto font-mono text-xs text-muted">{tl("locked")}</span>
              </Command.Item>
            ) : (
              m.lessons.map((slug) => {
                const lesson = getLesson(slug)!;
                return (
                  <Command.Item
                    key={slug}
                    value={`${lesson.title.en} ${lesson.title.ar} ${slug}`}
                    keywords={[lesson.summary.en, lesson.summary.ar, m.title.en, m.title.ar]}
                    className={itemCls}
                    onSelect={() => run(() => router.push(`/learn/${slug}`))}
                  >
                    <BookOpen className="h-4 w-4 text-primary" aria-hidden />
                    <span className="font-mono text-xs text-muted">{m.number}</span>
                    {tx(lesson.title, locale)}
                    <CornerDownLeft className="ms-auto h-3.5 w-3.5 text-muted opacity-0 [[aria-selected=true]_&]:opacity-100" aria-hidden />
                  </Command.Item>
                );
              })
            ),
          )}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
