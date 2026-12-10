"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

import { cn } from "@/shared/lib/cn";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_STYLES: Record<ToastTone, { className: string; icon: ReactNode }> = {
  success: {
    className: "border-win/30 bg-[#0d2418] text-cream",
    icon: <CheckCircle2 className="size-4 text-win" />,
  },
  error: {
    className: "border-lose/30 bg-[#241012] text-cream",
    icon: <AlertTriangle className="size-4 text-lose" />,
  },
  info: {
    className: "border-gold-400/25 bg-[#1d1a10] text-cream",
    icon: <Info className="size-4 text-gold-300" />,
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);
  const timers = useRef<number[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Портал доступен только после монтирования в браузере.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const scheduled = timers.current;
    return () => {
      scheduled.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      counter.current += 1;
      const id = counter.current;
      setItems((current) => [...current.slice(-2), { id, message, tone }]);
      const timer = window.setTimeout(() => dismiss(id), 3600);
      timers.current.push(timer);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted
        ? createPortal(
            <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4">
              {items.map((item) => {
                const style = TONE_STYLES[item.tone];
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "animate-pop pointer-events-auto flex w-full max-w-[420px] items-center gap-2.5 rounded-2xl border px-3.5 py-3 shadow-2xl backdrop-blur-xl",
                      style.className,
                    )}
                    role="status"
                  >
                    {style.icon}
                    <p className="flex-1 text-[13px] font-medium leading-snug">
                      {item.message}
                    </p>
                    <button
                      type="button"
                      onClick={() => dismiss(item.id)}
                      className="text-muted hover:text-cream"
                      aria-label="Скрыть"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast должен использоваться внутри ToastProvider");
  }
  return context;
}
