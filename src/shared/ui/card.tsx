import type { HTMLAttributes } from "react";

import { cn } from "@/shared/lib/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "outline" | "gold";
  padding?: "none" | "sm" | "md" | "lg";
}

const VARIANTS = {
  default: "border border-line bg-surface/85",
  elevated:
    "border border-line bg-gradient-to-b from-surface-2/95 to-surface/90 shadow-[0_24px_70px_-40px_rgba(0,0,0,0.9)]",
  outline: "border border-line bg-transparent",
  gold: "border border-gold-400/30 bg-gradient-to-b from-gold-400/[0.12] to-gold-500/[0.04]",
} as const;

const PADDINGS = {
  none: "",
  sm: "p-3.5",
  md: "p-4",
  lg: "p-5",
} as const;

export function Card({
  variant = "default",
  padding = "md",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl",
        VARIANTS[variant],
        PADDINGS[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
