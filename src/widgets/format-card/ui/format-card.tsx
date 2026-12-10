import Link from "next/link";
import {
  BellRing,
  ChevronRight,
  CreditCard,
  Spade,
  Ticket,
} from "lucide-react";

import { Card } from "@/shared/ui/card";

const STEPS = [
  {
    icon: BellRing,
    title: "Анонс",
    text: "Бот присылает уведомление о новом турнире.",
  },
  {
    icon: Ticket,
    title: "Регистрация",
    text: "Записываетесь в мини-приложении, видите свободные места.",
  },
  {
    icon: CreditCard,
    title: "Взнос",
    text: "Оплачиваете участие онлайн — место закреплено.",
  },
  {
    icon: Spade,
    title: "Игра",
    text: "Приходите к указанному времени с документом.",
  },
];

export function FormatCard() {
  return (
    <Card variant="elevated" padding="lg">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-bold tracking-[-0.02em]">
          Как проходит турнир
        </h2>
        <span className="text-[10px] uppercase tracking-[0.12em] text-muted">
          18+
        </span>
      </div>

      <div className="mt-3 space-y-3">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="flex items-start gap-3">
              <div className="relative">
                <span className="grid size-9 place-items-center rounded-xl border border-gold-400/20 bg-gold-400/[0.08] text-gold-300">
                  <Icon className="size-4" />
                </span>
                {index < STEPS.length - 1 ? (
                  <span className="absolute left-1/2 top-9 h-3 w-px -translate-x-1/2 bg-line" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-[12.5px] font-semibold text-cream">
                  {index + 1}. {step.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  {step.text}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <Link
        href="/tournaments"
        className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-white/[0.03] px-3.5 py-2.5 text-[12px] font-semibold text-cream transition-colors active:bg-white/[0.06]"
      >
        Все турниры федерации
        <ChevronRight className="size-4 text-muted" />
      </Link>
    </Card>
  );
}
