import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

import { cn } from "@/shared/lib/cn";

const CONTROL_CLASS =
  "w-full rounded-2xl border border-line bg-black/20 px-4 text-[15px] text-cream placeholder:text-muted/50 outline-none transition-colors focus:border-gold-400/50 focus:bg-black/30 focus:ring-2 focus:ring-gold-400/10 disabled:opacity-50";

export function Input({
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      className={cn(
        CONTROL_CLASS,
        "h-12",
        invalid && "border-lose/50 focus:border-lose/60 focus:ring-lose/10",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn(
        CONTROL_CLASS,
        "min-h-28 resize-none py-3 leading-relaxed",
        invalid && "border-lose/50 focus:border-lose/60 focus:ring-lose/10",
        className,
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(CONTROL_CLASS, "h-12 appearance-none pr-10", className)}
      {...props}
    >
      {children}
    </select>
  );
}

interface FieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {label ? (
        <label
          htmlFor={htmlFor}
          className="flex items-center justify-between gap-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted"
        >
          <span>{label}</span>
          {hint ? (
            <span className="text-[11px] font-medium normal-case tracking-normal text-muted/70">
              {hint}
            </span>
          ) : null}
        </label>
      ) : null}
      {children}
      {error ? <p className="text-[12px] text-lose">{error}</p> : null}
    </div>
  );
}

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
}

export function Checkbox({
  checked,
  onChange,
  children,
  className,
}: CheckboxProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white/[0.025] p-3.5 transition-colors active:bg-white/[0.05]",
        checked && "border-gold-400/30 bg-gold-400/[0.06]",
        className,
      )}
    >
      <span
        className={cn(
          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
          checked
            ? "border-gold-400 bg-gold-400 text-felt-950"
            : "border-line bg-black/20 text-transparent",
        )}
      >
        <svg viewBox="0 0 12 12" className="size-3" fill="none">
          <path
            d="M2 6.2 4.6 9 10 3.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="sr-only"
      />
      <span className="text-[13px] leading-relaxed text-cream/80">
        {children}
      </span>
    </label>
  );
}
