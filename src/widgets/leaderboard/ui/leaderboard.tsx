import { Crown, Flame } from "lucide-react";

import type { LeaderboardEntry } from "@/entities/user/model/types";
import { Avatar } from "@/shared/ui/avatar";
import { Card } from "@/shared/ui/card";
import { pluralRu } from "@/shared/lib/format/date";
import { formatNumber } from "@/shared/lib/format/money";
import { cn } from "@/shared/lib/cn";

const MEDALS = ["text-gold-300", "text-[#c9d2d8]", "text-[#c9926b]"];

export function Leaderboard({
  entries,
  currentUserId,
}: {
  entries: LeaderboardEntry[];
  currentUserId?: string;
}) {
  if (entries.length === 0) return null;

  return (
    <Card variant="elevated" padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Flame className="size-4 text-gold-400" />
          <h2 className="text-[15px] font-bold tracking-[-0.02em]">Рейтинг клуба</h2>
        </div>
        <span className="text-[10px] uppercase tracking-[0.12em] text-muted">
          сезон 2026
        </span>
      </div>

      <div className="divide-y divide-line/60">
        {entries.map((entry) => {
          const isMe = entry.userId === currentUserId;
          return (
            <div
              key={entry.userId}
              className={cn(
                "flex items-center gap-3 px-4 py-2.5",
                isMe && "bg-gold-400/[0.06]",
              )}
            >
              <span
                className={cn(
                  "tnum grid size-6 shrink-0 place-items-center rounded-lg text-[12px] font-bold",
                  entry.rank <= 3
                    ? cn("bg-white/[0.05]", MEDALS[entry.rank - 1])
                    : "text-muted",
                )}
              >
                {entry.rank <= 3 ? (
                  entry.rank === 1 ? (
                    <Crown className="size-3.5" />
                  ) : (
                    entry.rank
                  )
                ) : (
                  entry.rank
                )}
              </span>
              <Avatar
                name={entry.fullName}
                photoUrl={entry.photoUrl}
                size="xs"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-semibold text-cream">
                  {entry.fullName}
                  {isMe ? (
                    <span className="ml-1.5 text-[10px] font-bold text-gold-300">
                      вы
                    </span>
                  ) : null}
                </p>
                <p className="text-[10.5px] text-muted">
                  {entry.played} {pluralRu(entry.played, ["игра", "игры", "игр"])} ·
                  лучший стек {formatNumber(entry.bestStack)}
                </p>
              </div>
              <span className="tnum text-[12px] font-bold text-gold-300">
                {entry.points}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
