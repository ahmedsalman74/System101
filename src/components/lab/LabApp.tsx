"use client";

import { useCallback, useRef, useState } from "react";
import { DropdownMenu } from "radix-ui";
import { ChevronDown, Download, FolderOpen, LayoutTemplate, Save, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { t as tx } from "@/content";
import { clone } from "@/lab/build";
import { TEMPLATES } from "@/lab/templates";
import { exportDesign, type ExportFormat } from "@/lab/exportImage";
import type { Design } from "@/lab/types";
import { deleteMyDesign, listMyDesigns, loadMyDesign, saveMyDesign, saveMyLabPalette } from "@/server/actions";
import { DEFAULT_PALETTE } from "@/lab/library";
import { Button } from "@/components/ui/primitives";
import { LabEditor } from "./LabEditor";

type Saved = { id: string; name: string; updated_at: string };

const menuItem = "flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm outline-none data-[highlighted]:bg-surface-2";
const menuBox = "z-50 max-h-[60vh] min-w-64 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 text-fg shadow-float";

export function LabApp({
  initial,
  initialId,
  designs: initialDesigns,
  menu: savedMenu,
}: {
  initial: Design;
  initialId: string | null;
  designs: Saved[];
  /** The user's saved component menu; empty = default. */
  menu: string[];
}) {
  const t = useTranslations("lab");
  const locale = useLocale();
  const [base, setBase] = useState<Design>(initial);
  const [id, setId] = useState<string | null>(initialId);
  const [name, setName] = useState(initial.name);
  const [designs, setDesigns] = useState<Saved[]>(initialDesigns);
  const [saving, setSaving] = useState(false);
  const [menu, setMenu] = useState<string[]>(savedMenu.length ? savedMenu : DEFAULT_PALETTE);
  const saveMenu = useCallback(
    async (ids: string[] | null) => {
      try {
        const saved = await saveMyLabPalette(ids);
        setMenu(saved ?? DEFAULT_PALETTE);
        toast.success(ids ? t("menuSaved") : t("menuReset"));
      } catch {
        toast.error(t("menuFailed"));
        throw new Error("save failed");
      }
    },
    [t],
  );
  const current = useRef<Design>(initial);
  const onChange = useCallback((d: Design) => {
    current.current = d;
  }, []);

  const setUrl = (designId: string | null) => {
    const url = new URL(window.location.href);
    if (designId) url.searchParams.set("design", designId);
    else url.searchParams.delete("design");
    window.history.replaceState(window.history.state, "", url);
  };

  const open = (d: Design, designId: string | null) => {
    setBase(clone(d));
    current.current = d;
    setName(d.name);
    setId(designId);
    setUrl(designId);
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await saveMyDesign(id, { ...current.current, name: name.trim() || t("untitled") });
      if ("error" in res) throw new Error(res.error);
      setId(res.id);
      setUrl(res.id);
      setDesigns(await listMyDesigns());
      toast.success(t("saved"));
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ ...current.current, name }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(name || "design").replace(/[^\w-]+/g, "-").toLowerCase()}.system101.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportImage = async (format: ExportFormat) => {
    try {
      await exportDesign(format, name);
    } catch {
      toast.error(t("exportFailed"));
    }
  };

  return (
    <LabEditor
      initial={base}
      onChange={onChange}
      menu={menu}
      onSaveMenu={saveMenu}
      title={
        <input
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          aria-label={t("name")}
          placeholder={t("untitled")}
          className="font-display w-full max-w-md rounded-xl border border-transparent bg-transparent px-2 py-1 text-2xl font-bold tracking-tight text-fg outline-none hover:border-line focus:border-primary"
        />
      }
      actions={() => (
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button variant="outline" size="sm">
                <LayoutTemplate className="h-4 w-4" aria-hidden />
                {t("newFrom")}
                <ChevronDown className="h-3.5 w-3.5" aria-hidden />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={6} className={menuBox}>
                {TEMPLATES.map((tpl) => (
                  <DropdownMenu.Item key={tpl.id} className={menuItem} onSelect={() => open({ ...tpl.design, name: tx(tpl.name, locale) }, null)}>
                    {tx(tpl.name, locale)}
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button variant="outline" size="sm">
                <FolderOpen className="h-4 w-4" aria-hidden />
                {t("myDesigns")}
                <ChevronDown className="h-3.5 w-3.5" aria-hidden />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={6} className={menuBox}>
                {designs.length === 0 && <p className="px-3 py-2 text-sm text-muted">{t("noDesigns")}</p>}
                {designs.map((d) => (
                  <div key={d.id} className="flex items-center gap-1">
                    <DropdownMenu.Item
                      className={`${menuItem} flex-1`}
                      onSelect={async () => {
                        const res = await loadMyDesign(d.id);
                        if (res?.design) open({ ...res.design, name: res.name }, res.id);
                      }}
                    >
                      <span className="truncate">{d.name}</span>
                      <span className="ms-auto shrink-0 text-xs text-muted">{d.updated_at.slice(0, 10)}</span>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      className={`${menuItem} text-failure`}
                      aria-label={`${t("remove")} ${d.name}`}
                      onSelect={async () => {
                        await deleteMyDesign(d.id);
                        setDesigns((list) => list.filter((x) => x.id !== d.id));
                        if (d.id === id) {
                          setId(null);
                          setUrl(null);
                        }
                        toast(t("deleted"));
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </DropdownMenu.Item>
                  </div>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" aria-hidden />
                {t("export")}
                <ChevronDown className="h-3.5 w-3.5" aria-hidden />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={6} className={menuBox}>
                {(["png", "svg", "pdf"] as const).map((f) => (
                  <DropdownMenu.Item key={f} className={menuItem} onSelect={() => exportImage(f)}>
                    <span className="font-semibold uppercase">{f}</span>
                    <span className="ms-auto text-xs text-muted">{t(`exportAs.${f}`)}</span>
                  </DropdownMenu.Item>
                ))}
                <DropdownMenu.Item className={menuItem} onSelect={exportJson}>
                  <span className="font-semibold uppercase">json</span>
                  <span className="ms-auto text-xs text-muted">{t("exportAs.json")}</span>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
          <Button variant="primary" size="sm" onClick={save} disabled={saving}>
            <Save className="h-4 w-4" aria-hidden />
            {t("save")}
          </Button>
        </div>
      )}
    />
  );
}
