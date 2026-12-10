"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Coins,
  Layers,
  MapPin,
  Radio,
  Send,
  Ticket,
  Trophy,
  Users,
} from "lucide-react";

import { useAuth } from "@/features/auth-telegram/model/auth-context";
import type { TournamentDetails } from "@/entities/tournament/model/types";
import { useApiQuery } from "@/shared/api/use-query";
import { BRAND } from "@/shared/config/app";
import {
  formatDateWithWeekday,
  formatPlayers,
  formatTime,
} from "@/shared/lib/format/date";
import { formatMoney } from "@/shared/lib/format/money";
import { openTelegramLink } from "@/shared/lib/telegram/webapp";
import { TournamentStatusBadge } from "@/entities/tournament/ui/tournament-status-badge";
import { ParticipantsList } from "@/widgets/participants-list/ui/participants-list";
import { ResultsTable } from "@/widgets/results-table/ui/results-table";
import { RegistrationActions } from "@/features/register-for-tournament/ui/registration-actions";
import { Alert, EmptyState, Skeleton } from "@/shared/ui/feedback";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Progress } from "@/shared/ui/progress";
import { SectionHeader } from "@/shared/ui/section-header";

export function TournamentDetailView() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { me, refresh } = useAuth();
  const query = useApiQuery<TournamentDetails>(
    id ? `/api/tournaments/${id}` : null,
  );

  const details = query.data;
  const tournament = details?.tournament;
  const isFinished =
    tournament?.status === "finished" || tournament?.status === "cancelled";
  const confirmedCount =
    details?.participants.filter(
      (participant) => participant.registrationStatus === "confirmed",
    ).length ?? 0;
  async function handleRefresh() {
    await query.reload();
    await refresh();
  }

  function share() {
    if (!tournament) return;
    const url = window.location.href;
    const text = `${tournament.title} — ${formatDateWithWeekday(tournament.startsAt)}, ${formatTime(tournament.startsAt)} МСК`;
    openTelegramLink(
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    );
  }

  if (query.loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="h-44 rounded-[28px]" />
        <Skeleton className="h-52 rounded-3xl" />
        <Skeleton className="h-40 rounded-3xl" />
      </div>
    );
  }

  if (query.error || !details || !tournament) {
    return (
      <div className="space-y-4">
        <BackRow />
        <EmptyState
          icon={Trophy}
          title="Турнир не найден"
          description={query.error ?? "Возможно, анонс был удалён или ссылка устарела."}
          action={
            <Button variant="secondary" onClick={() => void query.reload()}>
              Обновить
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className={isFinished ? "animate-fade space-y-4" : "animate-fade space-y-4 pb-36"}>
      <BackRow onShare={share} />

      <div className="relative overflow-hidden rounded-[28px] border border-line bg-[linear-gradient(150deg,#123024_0%,#0a1912_60%,#07110c_100%)] p-5 shadow-[0_28px_70px_-40px_rgba(0,0,0,0.9)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />
        <div className="flex flex-wrap items-center gap-1.5">
          <TournamentStatusBadge status={tournament.status} />
          {tournament.isFull && !isFinished ? (
            <Badge tone="red">Мест нет</Badge>
          ) : null}
        </div>
        <h1 className="mt-3 text-[27px] font-bold leading-[1.08] tracking-[-0.04em]">
          {tournament.title}
        </h1>

        <div className="mt-4 grid gap-2 text-[12.5px] text-cream/80">
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="size-4 text-gold-400" />
            {formatDateWithWeekday(tournament.startsAt)}
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock className="size-4 text-gold-400" />
            Начало в {formatTime(tournament.startsAt)} МСК
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-gold-400" />
            <span>{tournament.venue}</span>
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <InfoTile
            icon={<Ticket className="size-3.5" />}
            label="Взнос за участие"
            value={formatMoney(tournament.buyIn)}
          />
          <InfoTile
            icon={<Coins className="size-3.5" />}
            label="Стек"
            value={new Intl.NumberFormat("ru-RU").format(tournament.startingStack)}
          />
          <InfoTile
            icon={<Layers className="size-3.5" />}
            label="Уровень"
            value={`${tournament.levelDurationMin} мин`}
          />
        </div>

        {tournament.status === "running" ? (
          <Link
            href={`/tv/${tournament.id}`}
            className="mt-4 flex items-center justify-between rounded-2xl border border-info/25 bg-info/10 px-3.5 py-2.5 text-[12px] font-semibold text-info"
          >
            <span className="inline-flex items-center gap-2">
              <Radio className="size-4" />
              Турнир идёт · игровой экран
            </span>
            <span className="text-[10px] uppercase tracking-[0.12em]">LIVE</span>
          </Link>
        ) : null}
      </div>

      <Card variant="elevated" padding="lg">
        <div className="mb-3 flex items-center justify-between text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5" />
            {tournament.occupied} из {tournament.maxPlayers} мест занято
          </span>
          <span
            className={
              tournament.isFull ? "font-semibold text-lose" : "font-semibold text-gold-300"
            }
          >
            {tournament.isFull
              ? "Лист ожидания"
              : `Свободно ${tournament.seatsLeft}`}
          </span>
        </div>
        <Progress value={tournament.occupied} max={tournament.maxPlayers} />
        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted">
          <span>Подтверждено: {confirmedCount}</span>
          <span className="text-right">
            Фишек в игре:{" "}
            {new Intl.NumberFormat("ru-RU").format(
              confirmedCount * tournament.startingStack,
            )}
          </span>
        </div>
      </Card>

      <Card variant="default" padding="lg">
        <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.02em]">
          <Trophy className="size-4 text-gold-400" />
          О турнире
        </h2>
        <p className="mt-2 whitespace-pre-line text-[12.5px] leading-relaxed text-muted">
          {tournament.description}
        </p>
        <p className="mt-3 border-t border-line/70 pt-3 text-[11px] leading-relaxed text-muted/70">
          Приходите за 20–30 минут до начала и возьмите документ, подтверждающий
          личность. Участие — с {BRAND.minAge} лет.
        </p>
      </Card>

      <section>
        <SectionHeader
          title="Участники"
          subtitle={formatPlayers(tournament.occupied)}
        />
        <ParticipantsList
          participants={details.participants}
          currentUserId={me?.user.id}
        />
      </section>

      {details.results.length > 0 ? (
        <section>
          <SectionHeader title="Итоги" subtitle="Результаты и рейтинговые очки" />
          <ResultsTable results={details.results} />
        </section>
      ) : null}

      {query.error ? <Alert tone="error">{query.error}</Alert> : null}

      <RegistrationActions tournament={tournament} onRefresh={handleRefresh} />
    </div>
  );
}

function BackRow({ onShare }: { onShare?: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <Link
        href="/tournaments"
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.03] py-1.5 pl-2 pr-3.5 text-[11.5px] font-semibold text-muted transition-colors hover:text-cream"
      >
        <ArrowLeft className="size-3.5" />
        К турнирам
      </Link>
      {onShare ? (
        <button
          type="button"
          onClick={onShare}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.03] px-3.5 py-1.5 text-[11.5px] font-semibold text-muted transition-colors hover:text-cream"
        >
          <Send className="size-3.5" />
          Поделиться
        </button>
      ) : null}
    </div>
  );
}

function InfoTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-black/20 px-3 py-2.5">
      <p className="flex items-center gap-1 text-[9px] uppercase tracking-[0.12em] text-muted">
        {icon}
        {label}
      </p>
      <p className="tnum mt-1 text-[13.5px] font-bold text-cream">{value}</p>
    </div>
  );
}
