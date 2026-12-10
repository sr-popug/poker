import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

interface PageHeadingProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
}

export function PageHeading({
  title,
  subtitle,
  icon: Icon,
  action,
  className,
}: PageHeadingProps) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-[24px] font-bold leading-tight tracking-[-0.035em] text-cream">
          {Icon ? <Icon className="size-5 text-gold-400" /> : null}
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function BackLink({
  href,
  label = "Назад",
}: {
  href: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      className="mb-3 inline-flex items-center gap-1 rounded-full border border-line bg-white/[0.03] py-1 pl-1.5 pr-3 text-[11.5px] font-semibold text-muted transition-colors hover:text-cream"
    >
      <ChevronRight className="size-3.5 rotate-180" />
      {label}
    </Link>
  );
}
