import { Medal, Trophy } from "lucide-react";

import type { ResultRow } from "@/entities/tournament/model/types";
import { formatNumber } from "@/shared/lib/format/money";
import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";

const PLACE_STYLE: Record<number, string> = {
  1: "border-gold-400/40 bg-gold-400/15 text-gold-200",
  2: "border-[#c9d2d8]/30 bg-[#c9d2d8]/10 text-[#dbe2e7]",
  3: "border-[#c9926b]/30 bg-[#c9926b]/10 text-[#e0a97f]",
};

export function ResultsTable({ results }: { results: ResultRow[] }) {
  if (results.length === 0) return null;

  return (
    <Card variant="elevated" padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Trophy className="size-4 text-gold-400" />
          <h2 className="text-[15px] font-bold tracking-[-0.02em]">Итоги турнира</h2>
        </div>
        <Medal className="size-4 text-muted/40" />
      </div>

      <div className="divide-y divide-line/50">
        {results.map((result) => (
          <div key={result.userId} className="flex items-center gap-3 px-4 py-2.5">
            <span
              className={cn(
                "tnum grid size-7 shrink-0 place-items-center rounded-lg border text-[12px] font-bold",
                PLACE_STYLE[result.place] ??
                  "border-line bg-white/[0.03] text-muted",
              )}
            >
              {result.place}
            </span>
            <p className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-cream">
              {result.fullName}
            </p>
            <div className="text-right">
              <p className="tnum text-[12px] font-semibold text-gold-200">
                {formatNumber(result.chips)} фишек
              </p>
              <p className="text-[10px] text-muted">+{result.points} очк.</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
