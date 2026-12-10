"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useParams } from "next/navigation";
import {
  Clock,
  Coins,
  Radio,
  Spade,
  Trophy,
  Users,
} from "lucide-react";

import type { BlindLevel } from "@/entities/tournament/model/blind-structure";
import { buildBlindStructure } from "@/entities/tournament/model/blind-structure";
import type { TournamentDetails } from "@/entities/tournament/model/types";
import { useApiQuery } from "@/shared/api/use-query";
import { BRAND } from "@/shared/config/app";
import { formatDateTime, formatTime } from "@/shared/lib/format/date";
import { formatNumber } from "@/shared/lib/format/money";
import { useNow } from "@/shared/lib/use-now";
import { cn } from "@/shared/lib/cn";
import { Logo } from "@/shared/ui/logo";

interface ScheduleState {
  current: BlindLevel | null;
  next: BlindLevel | null;
  remainingSec: number;
  completed: boolean;
  notStarted: boolean;
  startInSec: number;
}

function resolveSchedule(
  levels: BlindLevel[],
  startsAt: string,
  now: number,
): ScheduleState {
  if (levels.length === 0) {
    return {
      current: null,
      next: null,
      remainingSec: 0,
      completed: false,
      notStarted: false,
      startInSec: 0,
    };
  }

  const elapsedSec = (now - new Date(startsAt).getTime()) / 1000;
  if (elapsedSec < 0) {
    return {
      current: levels[0],
      next: levels[1] ?? null,
      remainingSec: levels[0].durationMin * 60,
      completed: false,
      notStarted: true,
      startInSec: Math.ceil(-elapsedSec),
    };
  }

  let acc = 0;
  for (let index = 0; index < levels.length; index += 1) {
    const level = levels[index];
    const end = acc + level.durationMin * 60;
    if (elapsedSec < end) {
      return {
        current: level,
        next: levels[index + 1] ?? null,
        remainingSec: Math.ceil(end - elapsedSec),
        completed: false,
        notStarted: false,
        startInSec: 0,
      };
    }
    acc = end;
  }

  return {
    current: levels[levels.length - 1],
    next: null,
    remainingSec: 0,
    completed: true,
    notStarted: false,
    startInSec: 0,
  };
}

function formatClock(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function TvView() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const query = useApiQuery<TournamentDetails>(
    id ? `/api/tournaments/${id}` : null,
  );
  const now = useNow(1000);
  const reload = query.reload;

  useEffect(() => {
    const timer = window.setInterval(() => {
      void reload();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [reload]);

  const details = query.data;
  const tournament = details?.tournament;
  const confirmed =
    details?.participants.filter(
      (participant) => participant.registrationStatus === "confirmed",
    ).length ?? 0;

  const levels = tournament
    ? buildBlindStructure(tournament.levelDurationMin)
    : [];
  const schedule =
    tournament && now
      ? resolveSchedule(levels, tournament.startsAt, now)
      : null;

  if (!tournament) {
    return (
      <div className="app-bg felt-texture flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <Logo size="lg" className="size-20 rounded-[26px]" />
        <p className="text-[20px] font-bold tracking-[-0.02em]">
          {query.loading ? "Загружаем игровой экран" : "Турнир не найден"}
        </p>
        <p className="text-[12px] text-muted">
          {query.error ?? "Откройте ссылку с параметром турнира."}
        </p>
        {query.error ? (
          <button
            type="button"
            onClick={() => void query.reload()}
            className="rounded-2xl border border-line bg-white/[0.05] px-4 py-2.5 text-[12px] font-semibold text-cream"
          >
            Обновить
          </button>
        ) : null}
      </div>
    );
  }

  const isBreak = schedule?.current?.isBreak ?? false;
  const notStarted = schedule?.notStarted ?? false;

  return (
    <div className="app-bg felt-texture relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_500px_at_50%_-10%,rgba(229,186,112,0.12),transparent_65%)]" />

      <div className="relative flex min-h-dvh flex-col px-5 py-4 sm:px-8 sm:py-6">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size="md" />
            <div>
              <p className="text-[14px] font-bold tracking-[-0.01em]">{BRAND.shortName}</p>
              <p className="text-[9px] uppercase tracking-[0.2em] text-muted">
                {BRAND.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {tournament.status === "running" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-lose/30 bg-lose/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-lose">
                <Radio className="size-3 animate-pulse" />
                Live
              </span>
            ) : (
              <span className="rounded-full border border-line bg-white/[0.04] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                {tournament.status === "finished" ? "Завершён" : "Скоро"}
              </span>
            )}
            <span className="tnum hidden text-[13px] font-semibold text-cream/70 sm:block">
              {now ? formatTime(new Date(now).toISOString()) : "--:--"} МСК
            </span>
          </div>
        </header>

        <div className="mt-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400/80">
            {formatDateTime(tournament.startsAt)} МСК · {tournament.venue}
          </p>
          <h1 className="mt-1.5 max-w-[900px] text-[clamp(24px,4vw,46px)] font-bold leading-[1.05] tracking-[-0.04em]">
            {tournament.title}
          </h1>
        </div>

        <main className="my-auto grid gap-6 py-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <section
            className={cn(
              "relative overflow-hidden rounded-[32px] border p-6 sm:p-10",
              isBreak
                ? "border-info/30 bg-info/[0.06]"
                : "border-gold-400/25 bg-[linear-gradient(150deg,rgba(23,52,38,0.9),rgba(8,18,13,0.95))]",
            )}
          >
            <Spade
              className="pointer-events-none absolute -right-8 -top-10 size-56 rotate-12 text-gold-300/[0.05]"
              fill="currentColor"
            />

            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full border border-line bg-black/25 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-gold-200">
                {notStarted
                  ? "Начало скоро"
                  : isBreak
                    ? "Перерыв"
                    : schedule?.completed
                      ? "Финал"
                      : schedule?.current?.label ?? "Уровень"}
              </span>
              {!notStarted && !schedule?.completed ? (
                <span className="text-[10px] uppercase tracking-[0.16em] text-muted">
                  до конца уровня
                </span>
              ) : null}
            </div>

            <p className="tnum mt-5 text-[clamp(64px,15vw,168px)] font-bold leading-[0.9] tracking-[-0.05em] text-cream">
              {notStarted
                ? formatClock(schedule?.startInSec ?? 0)
                : schedule?.completed
                  ? "00:00"
                  : formatClock(schedule?.remainingSec ?? 0)}
            </p>
            <p className="mt-2 text-[12px] text-muted">
              {notStarted
                ? "до старта турнира"
                : schedule?.completed
                  ? "уровни завершены"
                  : `уровень ${schedule?.current?.durationMin ?? 0} мин`}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
              <BlindCell
                label="Малый блайнд"
                value={schedule?.current?.smallBlind ?? 0}
                highlight={!isBreak}
              />
              <BlindCell
                label="Большой блайнд"
                value={schedule?.current?.bigBlind ?? 0}
                highlight={!isBreak}
              />
              <BlindCell
                label="Анте"
                value={schedule?.current?.ante ?? 0}
              />
            </div>

            {schedule?.next ? (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-black/25 px-4 py-2.5 text-[11px] text-muted">
                <span className="inline-flex items-center gap-2">
                  <Clock className="size-3.5 text-gold-400" />
                  Следующий: {schedule.next.isBreak ? "перерыв" : schedule.next.label}
                </span>
                <span className="tnum font-semibold text-cream/80">
                  {schedule.next.isBreak
                    ? `${schedule.next.durationMin} мин`
                    : `${new Intl.NumberFormat("ru-RU").format(schedule.next.smallBlind)} / ${new Intl.NumberFormat("ru-RU").format(schedule.next.bigBlind)}`}
                </span>
              </div>
            ) : null}
          </section>

          <aside className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <Metric
              icon={<Users className="size-5" />}
              label="Игроков"
              value={String(confirmed)}
              hint={`из ${tournament.maxPlayers} мест`}
            />
            <Metric
              icon={<Coins className="size-5" />}
              label="Фишек в игре"
              value={formatNumber(confirmed * tournament.startingStack)}
              hint="стартовые стеки игроков"
              gold
            />
            <Metric
              icon={<Trophy className="size-5" />}
              label="Стартовый стек"
              value={new Intl.NumberFormat("ru-RU").format(tournament.startingStack)}
              hint={`уровни по ${tournament.levelDurationMin} мин`}
            />
            <Metric
              icon={<Clock className="size-5" />}
              label="Уровень"
              value={String((schedule?.current?.index ?? 0) + 1)}
              hint={`из ${levels.length}`}
            />

            {tournament.status === "finished" && details && details.results.length > 0 ? (
              <div className="col-span-2 rounded-3xl border border-gold-400/25 bg-gold-400/[0.06] p-4 lg:col-span-1">
                <p className="text-[10px] uppercase tracking-[0.16em] text-gold-300">
                  Победители
                </p>
                <div className="mt-3 space-y-2">
                  {details.results.slice(0, 3).map((result) => (
                    <div key={result.userId} className="flex items-center gap-3">
                      <span className="tnum grid size-7 place-items-center rounded-lg border border-gold-400/30 bg-gold-400/10 text-[11px] font-bold text-gold-200">
                        {result.place}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
                        {result.fullName}
                      </span>
                      <span className="tnum text-[12px] text-gold-200">
                        {formatNumber(result.chips)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3 text-[10px] uppercase tracking-[0.16em] text-muted/60">
          <span>{BRAND.name}</span>
          <span>Спортивный покер · 18+ · без ставок вне турнира</span>
        </footer>
      </div>
    </div>
  );
}

function BlindCell({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border px-3 py-3 text-center sm:px-4 sm:py-4",
        highlight
          ? "border-gold-400/25 bg-gold-400/[0.08]"
          : "border-line bg-black/20",
      )}
    >
      <p className="text-[8.5px] uppercase tracking-[0.14em] text-muted sm:text-[9.5px]">
        {label}
      </p>
      <p className="tnum mt-1 text-[clamp(20px,3.4vw,40px)] font-bold leading-none text-cream">
        {value > 0 ? new Intl.NumberFormat("ru-RU").format(value) : "—"}
      </p>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  hint,
  gold = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  gold?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border p-4 sm:p-5",
        gold
          ? "border-gold-400/30 bg-gold-400/[0.08]"
          : "border-line bg-surface/60",
      )}
    >
      <span className={gold ? "text-gold-300" : "text-muted"}>{icon}</span>
      <p className="tnum mt-3 text-[clamp(20px,3vw,34px)] font-bold leading-none text-cream">
        {value}
      </p>
      <p className="mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
        {label}
      </p>
      {hint ? <p className="mt-0.5 text-[10px] text-muted/60">{hint}</p> : null}
    </div>
  );
}
