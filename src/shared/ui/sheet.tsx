"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { cn } from "@/shared/lib/cn";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  dismissible?: boolean;
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  dismissible = true,
}: SheetProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Портал доступен только после монтирования в браузере.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && dismissible) onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, dismissible]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === "string" ? title : "Окно"}
    >
      <button
        type="button"
        aria-label="Закрыть"
        className="absolute inset-0 animate-fade bg-black/65 backdrop-blur-[2px]"
        onClick={() => dismissible && onClose()}
        tabIndex={-1}
      />
      <div
        className={cn(
          "animate-sheet-up relative z-10 max-h-[92dvh] w-full max-w-[520px] overflow-hidden rounded-t-[32px] border border-line border-b-0 bg-gradient-to-b from-felt-800 to-felt-900 shadow-[0_-30px_80px_-20px_rgba(0,0,0,0.8)]",
          className,
        )}
      >
        <div className="flex justify-center pt-3" aria-hidden>
          <div className="h-1 w-10 rounded-full bg-white/15" />
        </div>

        <div className="flex items-start justify-between gap-4 px-5 pb-2 pt-4">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-cream">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                {description}
              </p>
            ) : null}
          </div>
          {dismissible ? (
            <button
              type="button"
              onClick={onClose}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-white/[0.04] text-muted transition-colors hover:text-cream"
              aria-label="Закрыть"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>

        <div className="max-h-[calc(92dvh-140px)] overflow-y-auto px-5 py-3">
          {children}
        </div>

        {footer ? (
          <div className="safe-bottom border-t border-line/70 bg-black/15 px-5 pb-4 pt-3">
            {footer}
          </div>
        ) : (
          <div className="safe-bottom h-3" />
        )}
      </div>
    </div>,
    document.body,
  );
}
