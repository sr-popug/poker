"use client";

import {
  ArrowUpRight,
  CalendarDays,
  Clock,
  MapPin,
  Radio,
  Spade,
  Ticket,
  Users,
} from "lucide-react";
import Link from "next/link";

import type { TournamentSummary } from "@/entities/tournament/model/types";
import { isRegistrationOpen } from "@/entities/tournament/model/types";
import {
  formatDateWithWeekday,
  formatTime,
  getCountdown,
} from "@/shared/lib/format/date";
import { formatMoney } from "@/shared/lib/format/money";
import { useNow } from "@/shared/lib/use-now";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";

export function NextTournamentHero({
  tournament,
}: {
  tournament: TournamentSummary;
}) {
  const now = useNow(30_000);
  const countdown = now ? getCountdown(tournament.startsAt) : null;
  const open = isRegistrationOpen(tournament);
  const registered = tournament.myRegistration?.status === "confirmed";
  const pending = tournament.myRegistration?.status === "pending_payment";

  return (
    <div className='relative overflow-hidden rounded-[28px] border border-gold-400/25 bg-[linear-gradient(145deg,#173426_0%,#0c1d15_52%,#08120d_100%)] shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]'>
      <Spade
        className='pointer-events-none absolute -right-10 -top-8 size-48 rotate-12 text-gold-300/[0.07]'
        fill='currentColor'
      />
      <div className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent' />

      <div className='relative p-4.5 p-5'>
        <div className='flex items-center justify-between gap-2'>
          <Badge tone='gold' dot>
            {open ? "Регистрация открыта" : "Ближайший турнир"}
          </Badge>
          {countdown ? (
            <span className='tnum text-[10.5px] font-semibold uppercase tracking-[0.1em] text-gold-300'>
              {countdown.days > 0
                ? `${countdown.days} д ${countdown.hours} ч`
                : countdown.hours > 0
                  ? `${countdown.hours} ч ${countdown.minutes} мин`
                  : `${countdown.minutes} мин`}
            </span>
          ) : null}
        </div>

        <h2 className='mt-3 max-w-[300px] text-[26px] font-bold leading-[1.06] tracking-[-0.04em] text-cream'>
          {tournament.title}
        </h2>

        <div className='mt-3.5 grid gap-1.5 text-[12px] text-cream/75'>
          <span className='inline-flex items-center gap-2'>
            <CalendarDays className='size-3.5 text-gold-400' />
            {formatDateWithWeekday(tournament.startsAt)}
            <span className='text-muted'>·</span>
            <Clock className='size-3.5 text-gold-400' />
            {formatTime(tournament.startsAt)} МСК
          </span>
          <span className='inline-flex items-center gap-2'>
            <MapPin className='size-3.5 shrink-0 text-gold-400' />
            <span className='truncate'>{tournament.venue}</span>
          </span>
        </div>

        <div className='mt-4 grid grid-cols-3 gap-2'>
          <div className='rounded-2xl border border-line bg-black/20 px-3 py-2'>
            <p className='text-[9px] uppercase tracking-[0.12em] text-muted'>
              Взнос
            </p>
            <p className='tnum mt-1 text-[14px] font-bold text-cream'>
              {formatMoney(tournament.buyIn)}
            </p>
          </div>
          <div className='rounded-2xl border border-line bg-black/20 px-3 py-2'>
            <p className='text-[9px] uppercase tracking-[0.12em] text-muted'>
              Стек
            </p>
            <p className='tnum mt-1 text-[14px] font-bold text-cream'>
              {new Intl.NumberFormat("ru-RU").format(tournament.startingStack)}
            </p>
          </div>
          <div className='rounded-2xl border border-line bg-black/20 px-3 py-2'>
            <p className='text-[9px] uppercase tracking-[0.12em] text-muted'>
              Уровни
            </p>
            <p className='tnum mt-1 text-[14px] font-bold text-cream'>
              {tournament.levelDurationMin} мин
            </p>
          </div>
        </div>

        <div className='mt-4'>
          <div className='mb-1.5 flex items-center justify-between text-[10.5px] text-muted'>
            <span className='inline-flex items-center gap-1.5'>
              <Users className='size-3.5' />
              {tournament.occupied} из {tournament.maxPlayers} мест
            </span>
            <span className={tournament.isFull ? "text-lose" : "text-gold-300"}>
              {tournament.isFull
                ? "Лист ожидания"
                : `Свободно ${tournament.seatsLeft}`}
            </span>
          </div>
          <Progress value={tournament.occupied} max={tournament.maxPlayers} />
        </div>

        <div className='mt-4 flex items-center gap-2'>
          <Link href={`/tournaments/${tournament.id}`} className='flex-1'>
            <Button
              fullWidth
              size='lg'
              icon={
                registered || pending ? (
                  <Ticket className='size-4' />
                ) : (
                  <ArrowUpRight className='size-4' />
                )
              }
            >
              {registered
                ? "Вы записаны"
                : pending
                  ? "Завершить регистрацию"
                  : open
                    ? tournament.isFull
                      ? "Встать в очередь"
                      : "Зарегистрироваться"
                    : "Подробнее"}
            </Button>
          </Link>
        </div>

        {tournament.status === "running" ? (
          <Link
            href={`/tv/${tournament.id}`}
            className='mt-2.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-info'
          >
            <Radio className='size-3.5' />
            Смотреть игровой экран
          </Link>
        ) : null}
      </div>
    </div>
  );
}
