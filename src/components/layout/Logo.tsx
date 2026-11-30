import { cn } from "@/lib/utils";

/** Brand mark: a lit 3D stack of three blocks + "System101" wordmark. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span dir="ltr" className={cn("font-display inline-flex items-center gap-2.5 font-bold tracking-tight", className)}>
      <svg viewBox="0 0 32 34" className="h-8 w-8 shrink-0" aria-hidden="true">
        {[0, 9, 18].map((o, i) => {
          const y = 20 - o;
          const m = i === 2 ? "var(--mat-compute)" : i === 1 ? "var(--mat-data)" : "var(--mat-queue)";
          return (
            <g key={o}>
              <polygon points={`3,${y} 16,${y + 7} 16,${y + 13} 3,${y + 6}`} style={{ fill: m }} />
              <polygon points={`29,${y} 16,${y + 7} 16,${y + 13} 29,${y + 6}`} style={{ fill: `color-mix(in oklab, ${m} 68%, black)` }} />
              <polygon points={`16,${y - 7} 29,${y} 16,${y + 7} 3,${y}`} style={{ fill: `color-mix(in oklab, ${m} 70%, white)` }} />
            </g>
          );
        })}
      </svg>
      {!compact && (
        <span className="text-[1.08em] leading-none">
          System<span className="ms-0.5 rounded-md bg-primary-soft px-1.5 py-0.5 text-primary">101</span>
        </span>
      )}
    </span>
  );
}
