import type { UserStats } from "@/entities/user/model/types";
import { pluralRu } from "@/shared/lib/format/date";
import { formatNumber } from "@/shared/lib/format/money";
import { Coins, Crown, Sparkles, Trophy } from "lucide-react";

import { StatTile } from "@/shared/ui/stat-tile";

export function StatsGrid({ stats }: { stats: UserStats }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <StatTile
        icon={<Trophy className="size-4" />}
        label="Турниров сыграно"
        value={stats.played}
        hint={
          stats.bestPlace ? `Лучшее место — ${stats.bestPlace}` : "Пока без результатов"
        }
      />
      <StatTile
        icon={<Crown className="size-4" />}
        label="Побед"
        value={stats.wins}
        hint={
          stats.bestStack
            ? `Лучший стек — ${formatNumber(stats.bestStack)}`
            : "Пока без фишек"
        }
      />
      <StatTile
        icon={<Coins className="size-4" />}
        label="Лучший стек"
        value={formatNumber(stats.bestStack)}
        hint="Фишек за игру"
        tone="gold"
      />
      <StatTile
        icon={<Sparkles className="size-4" />}
        label="Рейтинг клуба"
        value={stats.rank ? `#${stats.rank}` : "—"}
        hint={`${stats.points} ${pluralRu(stats.points, ["очко", "очка", "очков"])} рейтинга`}
        tone="gold"
      />
    </div>
  );
}
