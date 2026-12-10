import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

interface TabItem<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  count?: number;
}

interface TabsProps<T extends string> {
  items: Array<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: TabsProps<T>) {
  return (
    <div
      className={cn(
        "flex gap-1 rounded-2xl border border-line bg-black/20 p-1",
        className,
      )}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-[12.5px] font-semibold transition-all",
              active
                ? "bg-gradient-to-b from-gold-300 to-gold-500 text-felt-950 shadow-[0_8px_20px_-12px_rgba(229,186,112,0.8)]"
                : "text-muted hover:bg-white/[0.04] hover:text-cream",
            )}
          >
            {item.icon}
            {item.label}
            {typeof item.count === "number" ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  active ? "bg-felt-950/15" : "bg-white/[0.06] text-muted",
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
