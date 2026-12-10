import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@/shared/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-gold-300 via-gold-400 to-gold-500 text-felt-950 shadow-[0_14px_34px_-16px_rgba(229,186,112,0.75)] hover:brightness-[1.06] active:brightness-95",
  secondary:
    "border border-line bg-white/[0.045] text-cream hover:bg-white/[0.075] active:bg-white/[0.06]",
  ghost: "text-muted hover:bg-white/[0.05] hover:text-cream",
  danger:
    "border border-lose/25 bg-lose/10 text-lose hover:bg-lose/15 active:bg-lose/20",
  success:
    "border border-win/25 bg-win/10 text-win hover:bg-win/15 active:bg-win/20",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 rounded-xl px-3.5 text-[13px] gap-1.5",
  md: "h-11 rounded-2xl px-4 text-[14px] gap-2",
  lg: "h-13 rounded-2xl px-5 text-[15px] gap-2",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  fullWidth = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center font-semibold tracking-[-0.01em] transition-all duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45",
        VARIANTS[variant],
        SIZES[size],
        fullWidth && "w-full",
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
