"use client";

import { useMemo } from "react";
import { TEMPLATES } from "@/lab/templates";
import { simulate } from "@/lab/simulate";
import { LabCanvas } from "./LabCanvas";

/** Read-only, animated Lab stage used on the gate and the homepage. */
export function LabPreview({ template = "web-app", className }: { template?: string; className?: string }) {
  const design = TEMPLATES.find((t) => t.id === template)!.design;
  const sim = useMemo(() => simulate(design), [design]);
  return (
    <div className={className ?? "aspect-[16/10] overflow-hidden rounded-[28px] border border-line bg-stage shadow-float"}>
      <LabCanvas
        design={design}
        sim={sim}
        tool="move"
        selection={null}
        playing
        onSelect={() => {}}
        onMove={() => {}}
        onConnect={() => {}}
        onDropItem={() => {}}
        ariaLabel={design.name}
      />
    </div>
  );
}
