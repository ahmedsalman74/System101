"use client";

import { useMemo, useState } from "react";
import { Dialog } from "radix-ui";
import { ArrowDown, ArrowUp, Check, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { t as tx } from "@/content";
import { IsoNode } from "@/components/iso/IsoNode";
import { DEFAULT_PALETTE, getItem, LIBRARY, PROVIDERS, searchLibrary, type LibraryItem, type Provider } from "@/lab/library";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export const DRAG_TYPE = "application/x-system101-item";

/** A library component drawn as its 3D block. */
export function ItemIcon({ item, className }: { item: LibraryItem; className?: string }) {
  return (
    <svg viewBox="-62 -86 124 112" className={className} aria-hidden>
      <defs>
        <radialGradient id="iso-shadow">
          <stop offset="0" stopColor="var(--iso-shadow)" />
          <stop offset="1" stopColor="var(--iso-shadow)" stopOpacity={0} />
        </radialGradient>
      </defs>
      <IsoNode kind={item.kind} gx={0} gy={0} state="idle" look={item.look} />
    </svg>
  );
}

export function ProviderTag({ provider, className }: { provider: Provider; className?: string }) {
  const locale = useLocale();
  const p = PROVIDERS.find((x) => x.id === provider)!;
  if (provider === "generic") return null;
  return (
    <span
      className={cn("inline-block shrink-0 rounded-md px-1.5 py-px text-[10px] font-bold leading-4", className)}
      style={{ background: p.accent, color: p.ink }}
    >
      {tx(p.name, locale)}
    </span>
  );
}

function ItemButton({ item, onAdd }: { item: LibraryItem; onAdd: (id: string) => void }) {
  const locale = useLocale();
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(DRAG_TYPE, item.id);
        e.dataTransfer.effectAllowed = "copy";
      }}
      onClick={() => onAdd(item.id)}
      className="flex w-44 cursor-grab items-center gap-2 rounded-xl p-1.5 text-start transition-colors hover:bg-surface-2 active:cursor-grabbing lg:w-full"
      title={tx(item.blurb, locale)}
    >
      <span className="h-12 w-12 shrink-0 rounded-lg bg-stage">
        <ItemIcon item={item} className="h-full w-full" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-fg">{tx(item.name, locale)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <ProviderTag provider={item.provider} />
          <span className="truncate text-[11px] text-muted">{tx(item.blurb, locale)}</span>
        </span>
      </span>
    </button>
  );
}

/* --------------------------------------------------------------- panel */

export function PalettePanel({
  menu,
  restrictTo,
  onAdd,
  onSave,
}: {
  /** The user's menu (item ids). */
  menu: string[];
  /** Challenges: only these generic items, no library, no customizing. */
  restrictTo?: string[];
  onAdd: (id: string) => void;
  /** When set, the menu can be customized and saved. */
  onSave?: (ids: string[] | null) => Promise<void>;
}) {
  const t = useTranslations("lab");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const items = useMemo(
    () => (restrictTo ?? menu).map((id) => getItem(id)).filter((x): x is LibraryItem => !!x),
    [menu, restrictTo],
  );
  const shown = searchLibrary(query, items);
  const more = useMemo(() => {
    if (restrictTo || !query.trim()) return [];
    const inMenu = new Set(items.map((i) => i.id));
    return searchLibrary(query).filter((i) => !inMenu.has(i.id)).slice(0, 40);
  }, [query, items, restrictTo]);

  return (
    <>
      <div className="space-y-2 border-b border-line px-3 py-3">
        <div className="flex items-start justify-between gap-2 px-1">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-fg">{t("palette")}</h2>
            <p className="text-xs text-muted">{t("paletteHint")}</p>
          </div>
          {onSave && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-fg hover:bg-surface-2"
              aria-label={t("customize")}
              title={t("customize")}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
        <label className="relative block">
          <span className="sr-only">{t("searchComponents")}</span>
          <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-9 w-full rounded-xl border border-line bg-surface-2 ps-8 pe-2 text-sm text-fg outline-none placeholder:text-muted focus:border-primary"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-x-auto p-2 lg:overflow-y-auto">
        <ul className="flex gap-1.5 lg:flex-col">
          {shown.map((item) => (
            <li key={item.id} className="shrink-0">
              <ItemButton item={item} onAdd={onAdd} />
            </li>
          ))}
        </ul>
        {shown.length === 0 && more.length === 0 && <p className="px-2 py-3 text-sm text-muted">{t("noComponents")}</p>}
        {more.length > 0 && (
          <>
            <p className="mt-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{t("fromLibrary")}</p>
            <ul className="mt-1 flex gap-1.5 lg:flex-col">
              {more.map((item) => (
                <li key={item.id} className="shrink-0">
                  <ItemButton item={item} onAdd={onAdd} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {onSave && <PaletteCustomizer open={open} onOpenChange={setOpen} menu={menu} onSave={onSave} />}
    </>
  );
}

/* ----------------------------------------------------------- customizer */

function PaletteCustomizer({
  open,
  onOpenChange,
  menu,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  menu: string[];
  onSave: (ids: string[] | null) => Promise<void>;
}) {
  const t = useTranslations("lab");
  const locale = useLocale();
  const [draft, setDraft] = useState<string[]>(menu);
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState<Provider | "all">("all");
  const [busy, setBusy] = useState(false);

  const onOpen = (v: boolean) => {
    if (v) {
      setDraft(menu);
      setQuery("");
      setProvider("all");
    }
    onOpenChange(v);
  };

  const selected = new Set(draft);
  const results = searchLibrary(query, provider === "all" ? LIBRARY : LIBRARY.filter((i) => i.provider === provider));
  const toggle = (id: string) => setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const move = (i: number, by: number) =>
    setDraft((d) => {
      const j = i + by;
      if (j < 0 || j >= d.length) return d;
      const next = [...d];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const finish = async (ids: string[] | null) => {
    setBusy(true);
    try {
      await onSave(ids);
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-x-3 top-[4vh] z-50 mx-auto flex max-h-[92vh] max-w-5xl flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface text-fg shadow-float">
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <Dialog.Title className="font-display text-lg font-bold">{t("customizeTitle")}</Dialog.Title>
              <Dialog.Description className="text-sm text-muted">{t("customizeBody")}</Dialog.Description>
            </div>
            <Dialog.Close className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-surface-2" aria-label={t("close")}>
              <X className="h-4 w-4" aria-hidden />
            </Dialog.Close>
          </div>

          <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,1fr)_300px]">
            {/* library */}
            <section className="flex min-h-0 flex-col border-line md:border-e" aria-label={t("library")}>
              <div className="space-y-3 px-5 py-3">
                <label className="relative block">
                  <span className="sr-only">{t("searchComponents")}</span>
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
                  <input
                    type="search"
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("searchLibraryPlaceholder")}
                    className="h-10 w-full rounded-xl border border-line bg-surface-2 ps-9 pe-3 text-sm outline-none placeholder:text-muted focus:border-primary"
                  />
                </label>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("providers")}>
                  {(["all", ...PROVIDERS.map((p) => p.id)] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={provider === id}
                      onClick={() => setProvider(id)}
                      className={cn(
                        "cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                        provider === id ? "border-transparent bg-primary-fill text-primary-on" : "border-line hover:border-line-strong",
                      )}
                    >
                      {id === "all" ? t("allProviders") : tx(PROVIDERS.find((p) => p.id === id)!.name, locale)}
                    </button>
                  ))}
                </div>
              </div>
              <ul className="grid min-h-0 flex-1 auto-rows-min gap-1.5 overflow-y-auto px-5 pb-4 sm:grid-cols-2">
                {results.map((item) => {
                  const on = selected.has(item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(item.id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-2 rounded-xl border p-1.5 text-start transition-colors",
                          on ? "border-primary bg-primary-soft" : "border-line hover:border-line-strong",
                        )}
                      >
                        <span className="h-11 w-11 shrink-0 rounded-lg bg-stage">
                          <ItemIcon item={item} className="h-full w-full" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{tx(item.name, locale)}</span>
                          <span className="flex items-center gap-1.5">
                            <ProviderTag provider={item.provider} />
                            <span className="truncate text-[11px] text-muted">{tx(item.blurb, locale)}</span>
                          </span>
                        </span>
                        <span
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                            on ? "border-transparent bg-primary-fill text-primary-on" : "border-line-strong",
                          )}
                          aria-hidden
                        >
                          {on && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
                {results.length === 0 && <li className="text-sm text-muted">{t("noComponents")}</li>}
              </ul>
            </section>

            {/* menu order */}
            <section className="flex min-h-0 flex-col border-t border-line md:border-t-0" aria-label={t("yourMenu")}>
              <p className="px-4 pt-3 text-sm font-semibold">
                {t("yourMenu")} <span className="font-mono text-xs text-muted">({draft.length})</span>
              </p>
              <ol className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-2">
                {draft.map((id, i) => {
                  const item = getItem(id);
                  if (!item) return null;
                  return (
                    <li key={id} className="flex items-center gap-1.5 rounded-lg px-1 py-0.5 hover:bg-surface-2">
                      <span className="h-8 w-8 shrink-0 rounded-md bg-stage">
                        <ItemIcon item={item} className="h-full w-full" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm">{tx(item.name, locale)}</span>
                      <button type="button" className={iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label={t("moveUp", { name: tx(item.name, locale) })}>
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <button type="button" className={iconBtn} onClick={() => move(i, 1)} disabled={i === draft.length - 1} aria-label={t("moveDown", { name: tx(item.name, locale) })}>
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <button type="button" className={iconBtn} onClick={() => toggle(id)} aria-label={t("removeFromMenu", { name: tx(item.name, locale) })}>
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </li>
                  );
                })}
                {draft.length === 0 && <li className="px-1 text-sm text-muted">{t("emptyMenu")}</li>}
              </ol>
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
            <Button variant="ghost" size="sm" onClick={() => finish(null)} disabled={busy}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              {t("resetMenu")}
            </Button>
            <div className="flex gap-2">
              <Dialog.Close asChild>
                <Button variant="outline" size="sm">
                  {t("cancel")}
                </Button>
              </Dialog.Close>
              <Button variant="primary" size="sm" onClick={() => finish(draft)} disabled={busy || draft.length === 0}>
                <Check className="h-4 w-4" aria-hidden />
                {t("saveMenu")}
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const iconBtn = "flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface hover:text-fg disabled:cursor-default disabled:opacity-30";

export { DEFAULT_PALETTE };
