"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles, Trophy } from "lucide-react";

import { useAuth } from "@/features/auth-telegram/model/auth-context";
import type { TournamentSummary } from "@/entities/tournament/model/types";
import type { LeaderboardEntry } from "@/entities/user/model/types";
import { isUpcoming } from "@/entities/tournament/model/types";
import { BRAND } from "@/shared/config/app";
import { useApiQuery } from "@/shared/api/use-query";
import { NextTournamentHero } from "@/widgets/next-tournament-hero/ui/next-tournament-hero";
import { TournamentCard } from "@/widgets/tournament-card/ui/tournament-card";
import { StatsGrid } from "@/widgets/stats-grid/ui/stats-grid";
import { UpcomingList } from "@/widgets/upcoming-registrations/ui/upcoming-list";
import { FormatCard } from "@/widgets/format-card/ui/format-card";
import { Leaderboard } from "@/widgets/leaderboard/ui/leaderboard";
import { Card } from "@/shared/ui/card";
import { EmptyState, Skeleton } from "@/shared/ui/feedback";
import { SectionHeader } from "@/shared/ui/section-header";

export function HomeView() {
  const { me } = useAuth();
  const tournamentsQuery = useApiQuery<{ tournaments: TournamentSummary[] }>(
    "/api/tournaments?scope=upcoming&limit=8",
  );
  const leaderboardQuery = useApiQuery<{ entries: LeaderboardEntry[] }>(
    "/api/leaderboard?limit=5",
  );

  if (!me) return null;

  const upcoming = (tournamentsQuery.data?.tournaments ?? []).filter(isUpcoming);
  const hero = upcoming[0] ?? null;
  const rest = upcoming.slice(1, 4);
  const nextRegistrations = me.upcomingRegistrations;
  const firstName = me.user.firstName ?? me.user.fullName?.split(" ")[1] ?? "друг";

  return (
    <div className="animate-fade space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-400/80">
            {BRAND.city} · {BRAND.tagline}
          </p>
          <h1 className="mt-1.5 text-[26px] font-bold leading-tight tracking-[-0.04em]">
            Привет, <span className="text-gold-gradient">{firstName}</span>
          </h1>
        </div>
        <Link
          href="/profile"
          className="grid size-10 shrink-0 place-items-center rounded-2xl border border-line bg-white/[0.04] text-muted transition-colors hover:text-cream"
          aria-label="Статистика профиля"
        >
          <Trophy className="size-4" />
        </Link>
      </div>

      {tournamentsQuery.loading ? (
        <Skeleton className="h-[320px] rounded-[28px]" />
      ) : hero ? (
        <NextTournamentHero tournament={hero} />
      ) : (
        <EmptyState
          icon={Trophy}
          title="Анонсов пока нет"
          description="Как только федерация объявит турнир, бот пришлёт уведомление, а он появится здесь."
        />
      )}

      {nextRegistrations.length > 0 ? (
        <UpcomingList registrations={nextRegistrations} />
      ) : null}

      <section>
        <SectionHeader
          title="Ваша статистика"
          subtitle={
            me.stats.rank
              ? `${me.stats.rank} место из ${me.stats.totalRankedPlayers} в рейтинге клуба`
              : "Сыграйте первый турнир, чтобы попасть в рейтинг"
          }
          action={
            <Link
              href="/profile"
              className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-gold-300"
            >
              Подробнее
              <ArrowRight className="size-3.5" />
            </Link>
          }
        />
        <StatsGrid stats={me.stats} />
      </section>

      {rest.length > 0 ? (
        <section>
          <SectionHeader
            title="Афиша"
            subtitle="Ближайшие турниры федерации"
            action={
              <Link
                href="/tournaments"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-gold-300"
              >
                Все
                <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          <div className="space-y-2.5">
            {rest.map((tournament) => (
              <TournamentCard key={tournament.id} tournament={tournament} />
            ))}
          </div>
        </section>
      ) : null}

      <FormatCard />

      {me.isAdmin ? (
        <Link href="/admin" className="block">
          <Card
            variant="gold"
            padding="md"
            className="flex items-center gap-3 transition-transform active:scale-[0.99]"
          >
            <span className="grid size-10 place-items-center rounded-2xl border border-gold-400/30 bg-gold-400/10 text-gold-300">
              <ShieldCheck className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-cream">Админ-панель</p>
              <p className="mt-0.5 text-[11px] text-muted">
                Пользователи, блокировки, турниры и итоги
              </p>
            </div>
            <ArrowRight className="size-4 text-gold-300" />
          </Card>
        </Link>
      ) : null}

      {leaderboardQuery.loading ? (
        <Skeleton className="h-64" />
      ) : (
        <Leaderboard
          entries={leaderboardQuery.data?.entries ?? []}
          currentUserId={me.user.id}
        />
      )}

      <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-[10.5px] text-muted/60">
        <Sparkles className="size-3" />
        Спортивный покер · участие с {BRAND.minAge} лет
      </p>
    </div>
  );
}
