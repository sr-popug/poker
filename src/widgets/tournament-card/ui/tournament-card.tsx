import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  Clock,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";

import type { TournamentSummary } from "@/entities/tournament/model/types";
import { RegistrationStatusBadge } from "@/entities/registration/ui/registration-status-badge";
import { TournamentStatusBadge } from "@/entities/tournament/ui/tournament-status-badge";
import { formatDayNumber, formatMonthShort, formatTime } from "@/shared/lib/format/date";
import { formatMoney } from "@/shared/lib/format/money";
import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";
import { Progress } from "@/shared/ui/progress";

export function TournamentCard({
  tournament,
  className,
}: {
  tournament: TournamentSummary;
  className?: string;
}) {
  const registration = tournament.myRegistration;

  return (
    <Link
      href={`/tournaments/${tournament.id}`}
      className={cn("block transition-transform active:scale-[0.99]", className)}
    >
      <Card variant="elevated" padding="none" className="p-3.5">
        <div className="flex items-start gap-3.5">
          <div className="grid w-12 shrink-0 place-items-center rounded-2xl border border-line bg-black/25 py-2">
            <span className="tnum text-[21px] font-bold leading-none text-cream">
              {formatDayNumber(tournament.startsAt)}
            </span>
            <span className="mt-1 text-[9px] font-bold tracking-[0.12em] text-gold-400">
              {formatMonthShort(tournament.startsAt)}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 text-[15px] font-bold leading-snug tracking-[-0.015em] text-cream">
                {tournament.title}
              </h3>
              <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted/60" />
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" />
                {formatTime(tournament.startsAt)}
              </span>
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="size-3.5 shrink-0" />
                <span className="truncate">{tournament.venue}</span>
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {registration ? (
                <RegistrationStatusBadge status={registration.status} short />
              ) : (
                <TournamentStatusBadge status={tournament.status} />
              )}
              {tournament.status === "announced" ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-1 text-[10.5px] font-semibold text-muted">
                  <Ticket className="size-3 text-gold-400" />
                  {formatMoney(tournament.buyIn)}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 border-t border-line/70 pt-3">
          <div className="flex flex-1 items-center gap-1.5 text-[10.5px] text-muted">
            <Users className="size-3.5" />
            <span className="tnum">
              {tournament.occupied}/{tournament.maxPlayers}
            </span>
            <Progress
              value={tournament.occupied}
              max={tournament.maxPlayers}
              className="ml-1 h-1 flex-1"
            />
          </div>
          <span
            className={cn(
              "text-[10.5px] font-semibold",
              tournament.isFull ? "text-lose" : "text-gold-300",
            )}
          >
            {tournament.isFull
              ? "Мест нет"
              : `Свободно ${tournament.seatsLeft}`}
          </span>
          <CalendarDays className="size-3.5 text-muted/40" />
        </div>
      </Card>
    </Link>
  );
}
