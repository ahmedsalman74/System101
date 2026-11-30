"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Lightbulb, RotateCcw, Send, Star, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { t as tx } from "@/content";
import { clone } from "@/lab/build";
import { evaluate, getChallenge, type Objective } from "@/lab/challenges";
import type { Design } from "@/lab/types";
import { submitChallenge } from "@/server/actions";
import { Link } from "@/i18n/navigation";
import { LabEditor } from "@/components/lab/LabEditor";
import { Button, Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function Stars({ n, size = "h-4 w-4" }: { n: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-hidden>
      {[1, 2, 3].map((i) => (
        <Star key={i} className={cn(size, i <= n ? "fill-[var(--mat-network)] text-[var(--mat-network)]" : "text-line-strong")} />
      ))}
    </span>
  );
}

export function useObjectiveText() {
  const t = useTranslations("challenges");
  const locale = useLocale();
  const num = (v: number) => new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-US").format(v);
  return (o: Objective) => {
    switch (o.type) {
      case "errors": return t("obj.errors", { v: `${Math.round(o.max * 1000) / 10}%` });
      case "p95": return t("obj.p95", { v: num(o.max) });
      case "cost": return t("obj.cost", { v: num(o.max) });
      case "chaos": return t("obj.chaos", { v: `${Math.round(o.max * 100)}%` });
      case "backlog": return t("obj.backlog");
    }
  };
}

export function ChallengePlay({ challengeId, bestStars }: { challengeId: string; bestStars: number }) {
  const challenge = getChallenge(challengeId)!;
  const t = useTranslations("challenges");
  const locale = useLocale();
  const objText = useObjectiveText();
  const [initial, setInitial] = useState<Design>(() => clone(challenge.start));
  const [design, setDesign] = useState<Design>(initial);
  const [showHint, setShowHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [best, setBest] = useState(bestStars);
  const latest = useRef(design);
  const onChange = useCallback((d: Design) => {
    latest.current = d;
    setDesign(d);
  }, []);
  const live = useMemo(() => evaluate(challenge, design), [challenge, design]);
  const Back = locale === "ar" ? ArrowRight : ArrowLeft;

  const submit = async () => {
    setSubmitting(true);
    try {
      const res = await submitChallenge(challenge.id, latest.current);
      if ("error" in res) throw new Error(res.error);
      const { evaluation, xpGained } = res;
      if (!evaluation.valid) toast.error(t("resultInvalid"));
      else if (evaluation.stars === 0) toast(t("resultNone"));
      else {
        setBest((b) => Math.max(b, evaluation.stars));
        toast.success(t("resultStars", { n: evaluation.stars }), {
          description: xpGained > 0 ? t("xpGained", { xp: xpGained }) : t("noNewXp"),
        });
      }
    } catch {
      toast.error("Error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LabEditor
      initial={initial}
      allowed={challenge.palette}
      fixedTraffic={challenge.traffic}
      onChange={onChange}
      title={
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/challenges" className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2" aria-label={t("back")}>
            <Back className="h-4 w-4" aria-hidden />
          </Link>
          <span className="rounded-lg bg-primary-soft px-2 py-0.5 font-mono text-xs font-semibold text-primary">#{challenge.number}</span>
          <h1 className="font-display text-2xl font-bold tracking-tight text-fg">{tx(challenge.title, locale)}</h1>
          <Stars n={best} />
        </div>
      }
      actions={() => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-label={t("reset")}
            title={t("reset")}
            onClick={() => {
              const fresh = clone(challenge.start);
              setInitial(fresh);
              setDesign(fresh);
              latest.current = fresh;
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
          </Button>
          <Button variant="primary" size="sm" onClick={submit} disabled={submitting}>
            <Send className="h-4 w-4" aria-hidden />
            {submitting ? t("submitting") : t("submit")}
          </Button>
        </div>
      )}
      side={() => (
        <>
          <Card className="p-4">
            <p className="text-xs font-semibold text-failure">{t("incident")}</p>
            <p className="mt-1.5 text-sm leading-6 text-fg">{tx(challenge.story, locale)}</p>
            <p className="mt-2 font-mono text-xs text-muted" dir="ltr">
              {t("traffic", { n: challenge.traffic.toLocaleString("en-US") })}
            </p>
            <button
              type="button"
              onClick={() => setShowHint((s) => !s)}
              aria-expanded={showHint}
              className="mt-3 flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary"
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden />
              {t("hint")}
            </button>
            {showHint && <p className="mt-1.5 rounded-xl bg-primary-soft p-3 text-sm leading-6 text-fg">{tx(challenge.hint, locale)}</p>}
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-fg">{t("objectives")}</h2>
              <Stars n={live.stars} />
            </div>
            <ol className="mt-3 space-y-3">
              {[0, 1, 2].map((tier) => (
                <li key={tier}>
                  <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                    <Stars n={tier + 1} size="h-3 w-3" /> {t("tier", { n: tier + 1 })} · +{challenge.xp[tier]} XP
                  </p>
                  <ul className="space-y-1">
                    {live.objectives
                      .filter((o) => o.tier === tier)
                      .map((o, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span
                            className={cn(
                              "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full",
                              o.pass ? "bg-success text-surface" : "bg-failure-fill text-failure",
                            )}
                            aria-hidden
                          >
                            {o.pass ? <Check className="h-3 w-3" strokeWidth={3} /> : <X className="h-3 w-3" strokeWidth={3} />}
                          </span>
                          <span className="sr-only">{o.pass ? "✓" : "✗"}</span>
                          <span className={o.pass ? "text-fg" : "text-muted"}>{objText(o.objective)}</span>
                        </li>
                      ))}
                  </ul>
                </li>
              ))}
            </ol>
            {!live.valid && <p className="mt-3 text-xs text-failure">{t("resultInvalid")}</p>}
          </Card>
        </>
      )}
    />
  );
}
