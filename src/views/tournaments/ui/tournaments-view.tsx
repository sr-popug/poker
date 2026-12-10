"use client";

import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  Clock,
  History,
  MapPin,
  Trophy,
  Users,
} from "lucide-react";
import { useState } from "react";

import type { TournamentSummary } from "@/entities/tournament/model/types";
import { useApiQuery } from "@/shared/api/use-query";
import { formatDateWithWeekday, formatPlayers, formatTime } from "@/shared/lib/format/date";
import { formatMoney } from "@/shared/lib/format/money";
import { TournamentCard } from "@/widgets/tournament-card/ui/tournament-card";
import { TournamentStatusBadge } from "@/entities/tournament/ui/tournament-status-badge";
import { PageHeading } from "@/shared/ui/page-heading";
import { Tabs } from "@/shared/ui/tabs";
import { Alert, EmptyState, Skeleton } from "@/shared/ui/feedback";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";

type Scope = "upcoming" | "past";

export function TournamentsView() {
  const [scope, setScope] = useState<Scope>("upcoming");
  const query = useApiQuery<{ tournaments: TournamentSummary[] }>(
    `/api/tournaments?scope=${scope}&limit=60`,
  );

  const tournaments = query.data?.tournaments ?? [];

  return (
    <div className="animate-fade">
      <PageHeading
        title="Турниры"
        subtitle="Расписание, регистрация и итоги федерации"
        icon={Trophy}
      />

      <Tabs
        value={scope}
        onChange={setScope}
        items={[
          {
            value: "upcoming",
            label: "Ближайшие",
            icon: <CalendarDays className="size-3.5" />,
          },
          {
            value: "past",
            label: "Прошедшие",
            icon: <History className="size-3.5" />,
          },
        ]}
      />

      <div className="mt-4 space-y-2.5">
        {query.loading ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </>
        ) : query.error ? (
          <Alert tone="error">
            <div className="space-y-2">
              <p>{query.error}</p>
              <Button size="sm" variant="secondary" onClick={() => void query.reload()}>
                Повторить
              </Button>
            </div>
          </Alert>
        ) : tournaments.length === 0 ? (
          <EmptyState
            icon={scope === "upcoming" ? CalendarDays : History}
            title={
              scope === "upcoming"
                ? "Ближайших турниров нет"
                : "Пока нет прошедших турниров"
            }
            description={
              scope === "upcoming"
                ? "Следите за анонсами бота — уведомление придёт автоматически."
                : "Результаты завершённых турниров будут собираться здесь."
            }
          />
        ) : scope === "upcoming" ? (
          tournaments.map((tournament) => (
            <TournamentCard key={tournament.id} tournament={tournament} />
          ))
        ) : (
          tournaments.map((tournament) => (
            <PastTournamentRow key={tournament.id} tournament={tournament} />
          ))
        )}
      </div>
    </div>
  );
}

function PastTournamentRow({ tournament }: { tournament: TournamentSummary }) {
  return (
    <Link
      href={`/tournaments/${tournament.id}`}
      className="block transition-transform active:scale-[0.99]"
    >
      <Card padding="none" className="p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <TournamentStatusBadge status={tournament.status} dot={false} />
              <span className="inline-flex items-center gap-1 text-[10.5px] text-muted">
                <Users className="size-3" />
                {formatPlayers(tournament.occupied)}
              </span>
            </div>
            <h3 className="mt-2 line-clamp-2 text-[14px] font-bold leading-snug text-cream">
              {tournament.title}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5" />
                {formatDateWithWeekday(tournament.startsAt)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" />
                {formatTime(tournament.startsAt)}
              </span>
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="size-3.5 shrink-0" />
                <span className="truncate">{tournament.venue}</span>
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="tnum text-[12px] font-semibold text-gold-300">
              {formatMoney(tournament.buyIn)}
            </span>
            <ChevronRight className="size-4 text-muted/50" />
          </div>
        </div>
      </Card>
    </Link>
  );
}
