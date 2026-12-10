import Link from "next/link";
import { ChevronRight, History } from "lucide-react";

import type { UserResult } from "@/entities/user/model/types";
import { formatDate, formatPlayers } from "@/shared/lib/format/date";
import { formatNumber } from "@/shared/lib/format/money";
import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";

const PLACE_STYLE: Record<number, string> = {
  1: "border-gold-400/40 bg-gold-400/15 text-gold-200",
  2: "border-[#c9d2d8]/30 bg-[#c9d2d8]/10 text-[#dbe2e7]",
  3: "border-[#c9926b]/30 bg-[#c9926b]/10 text-[#e0a97f]",
};

export function ResultsList({
  results,
  title = "Результаты",
  limit,
  emptyText = "Сыграйте первый турнир — здесь появится статистика.",
}: {
  results: UserResult[];
  title?: string;
  limit?: number;
  emptyText?: string;
}) {
  const items = typeof limit === "number" ? results.slice(0, limit) : results;

  return (
    <Card variant="elevated" padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <History className="size-4 text-gold-400" />
          <h2 className="text-[15px] font-bold tracking-[-0.02em]">{title}</h2>
        </div>
        <span className="text-[10px] uppercase tracking-[0.12em] text-muted">
          {results.length} записей
        </span>
      </div>

      {items.length === 0 ? (
        <p className="px-4 py-5 text-[12.5px] leading-relaxed text-muted">
          {emptyText}
        </p>
      ) : (
        <div className="divide-y divide-line/50">
          {items.map((result) => (
            <Link
              key={result.id}
              href={`/tournaments/${result.tournamentId}`}
              className="flex items-center gap-3 px-4 py-3 transition-colors active:bg-white/[0.03]"
            >
              <span
                className={cn(
                  "tnum grid size-8 shrink-0 place-items-center rounded-xl border text-[12.5px] font-bold",
                  PLACE_STYLE[result.place] ??
                    "border-line bg-white/[0.03] text-muted",
                )}
              >
                {result.place}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-semibold text-cream">
                  {result.tournamentTitle}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  {formatDate(result.startsAt)} · {formatPlayers(result.players)}
                </p>
              </div>
              <div className="text-right">
                <p className="tnum text-[12px] font-semibold text-gold-200">
                  {formatNumber(result.chips)} фишек
                </p>
                <p className="text-[10px] text-muted">+{result.points} очк.</p>
              </div>
              <ChevronRight className="size-3.5 shrink-0 text-muted/40" />
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
}
