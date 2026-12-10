import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

interface StatTileProps {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: string;
  className?: string;
  tone?: "default" | "gold";
}

export function StatTile({
  icon,
  label,
  value,
  hint,
  className,
  tone = "default",
}: StatTileProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-line bg-surface/80 p-3.5",
        tone === "gold" &&
          "border-gold-400/25 bg-gradient-to-b from-gold-400/[0.1] to-transparent",
        className,
      )}
    >
      <div
        className={cn(
          "mb-2 grid size-8 place-items-center rounded-xl border border-line bg-white/[0.04] text-muted",
          tone === "gold" && "border-gold-400/20 bg-gold-400/10 text-gold-300",
        )}
      >
        {icon}
      </div>
      <p className="tnum text-[20px] font-bold leading-none tracking-[-0.03em] text-cream">
        {value}
      </p>
      <p className="mt-1.5 text-[11px] font-medium leading-tight text-muted">
        {label}
      </p>
      {hint ? <p className="mt-0.5 text-[10px] text-muted/60">{hint}</p> : null}
    </div>
  );
}
