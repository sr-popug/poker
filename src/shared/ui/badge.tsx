import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

export type BadgeTone =
  | "neutral"
  | "gold"
  | "green"
  | "red"
  | "blue"
  | "muted";

const TONES: Record<BadgeTone, string> = {
  neutral: "border-line bg-white/[0.05] text-cream/80",
  gold: "border-gold-400/25 bg-gold-400/10 text-gold-300",
  green: "border-win/25 bg-win/10 text-win",
  red: "border-lose/25 bg-lose/10 text-lose",
  blue: "border-info/25 bg-info/10 text-info",
  muted: "border-line bg-transparent text-muted",
};

interface BadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}

export function Badge({
  tone = "neutral",
  icon,
  children,
  className,
  dot = false,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none tracking-[0.01em]",
        TONES[tone],
        className,
      )}
    >
      {dot ? (
        <span
          className={cn(
            "size-1.5 rounded-full",
            tone === "green" && "bg-win",
            tone === "red" && "bg-lose",
            tone === "gold" && "bg-gold-400",
            tone === "blue" && "bg-info",
            (tone === "neutral" || tone === "muted") && "bg-muted",
          )}
        />
      ) : null}
      {icon}
      {children}
    </span>
  );
}
