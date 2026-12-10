import { Spade } from "lucide-react";

import { BRAND } from "@/shared/config/app";
import { cn } from "@/shared/lib/cn";

const SIZES = {
  sm: "size-9 rounded-xl",
  md: "size-11 rounded-2xl",
  lg: "size-14 rounded-2xl",
} as const;

const ICON_SIZES = {
  sm: "size-4",
  md: "size-5",
  lg: "size-7",
} as const;

export function Logo({
  size = "md",
  className,
}: {
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative grid place-items-center border border-gold-400/30 bg-gradient-to-br from-gold-400/20 via-felt-800 to-felt-900 text-gold-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
        SIZES[size],
        className,
      )}
      aria-label={BRAND.shortName}
    >
      <Spade className={ICON_SIZES[size]} fill="currentColor" strokeWidth={1.2} />
    </div>
  );
}

export function BrandHeader() {
  return (
    <div className="flex items-center gap-3">
      <Logo />
      <div className="leading-tight">
        <p className="text-[15px] font-bold tracking-[-0.01em] text-cream">
          {BRAND.shortName}
        </p>
        <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
          {BRAND.tagline}
        </p>
      </div>
    </div>
  );
}
