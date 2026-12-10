import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      className={cn("size-5 animate-spin text-gold-400", className)}
      aria-label="Загрузка"
    />
  );
}

export function LoadingBlock({ label = "Загружаем данные" }: { label?: string }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-muted">
      <Spinner className="size-6" />
      <p className="text-[13px]">{label}</p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded-2xl", className)} />;
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-white/[0.015] px-6 py-10 text-center",
        className,
      )}
    >
      <div className="mb-3 grid size-12 place-items-center rounded-2xl border border-line bg-white/[0.04] text-muted">
        <Icon className="size-5" />
      </div>
      <p className="text-[15px] font-semibold text-cream">{title}</p>
      {description ? (
        <p className="mt-1 max-w-[280px] text-[12.5px] leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

type AlertTone = "error" | "warning" | "info" | "success";

const ALERT_STYLES: Record<AlertTone, { className: string; icon: LucideIcon }> = {
  error: { className: "border-lose/25 bg-lose/10 text-lose", icon: AlertTriangle },
  warning: {
    className: "border-gold-400/25 bg-gold-400/10 text-gold-200",
    icon: AlertTriangle,
  },
  info: { className: "border-info/25 bg-info/10 text-info", icon: Info },
  success: {
    className: "border-win/25 bg-win/10 text-win",
    icon: CheckCircle2,
  },
};

export function Alert({
  tone = "info",
  children,
  className,
}: {
  tone?: AlertTone;
  children: ReactNode;
  className?: string;
}) {
  const style = ALERT_STYLES[tone];
  const Icon = style.icon;
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border p-3 text-[12.5px] leading-relaxed",
        style.className,
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
