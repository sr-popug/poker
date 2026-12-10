import { cn } from "@/shared/lib/cn";

interface ProgressProps {
  value: number;
  max: number;
  className?: string;
  barClassName?: string;
  label?: string;
}

export function Progress({
  value,
  max,
  className,
  barClassName,
  label,
}: ProgressProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]", className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
    >
      <div
        className={cn(
          "h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-300 transition-[width] duration-500",
          barClassName,
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
