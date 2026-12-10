"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Phone,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";

import { useAuth } from "@/features/auth-telegram/model/auth-context";
import { BRAND } from "@/shared/config/app";
import { formatBirthDate, formatDate, pluralRu } from "@/shared/lib/format/date";
import { openExternalLink } from "@/shared/lib/telegram/webapp";
import { ProfileHeader } from "@/widgets/profile-header/ui/profile-header";
import { StatsGrid } from "@/widgets/stats-grid/ui/stats-grid";
import { ResultsList } from "@/widgets/user-results/ui/results-list";
import { UpcomingList } from "@/widgets/upcoming-registrations/ui/upcoming-list";
import { Card } from "@/shared/ui/card";
import { PageHeading } from "@/shared/ui/page-heading";
import { SectionHeader } from "@/shared/ui/section-header";

export function ProfileView() {
  const { me } = useAuth();
  if (!me) return null;

  const { user, stats } = me;

  return (
    <div className="animate-fade space-y-5">
      <PageHeading
        title="Профиль"
        subtitle="Личные данные, статистика и история игр"
        icon={UserRound}
      />

      <ProfileHeader user={user} rank={stats.rank} />

      <StatsGrid stats={stats} />

      <div className="grid grid-cols-2 gap-2.5">
        <InfoCard
          icon={<BadgeCheck className="size-4" />}
          label="Игр в зачёте"
          value={String(stats.played)}
          hint={`${stats.wins} ${pluralRu(stats.wins, ["победа", "победы", "побед"])}`}
        />
        <InfoCard
          icon={<Trophy className="size-4" />}
          label="Лучшее место"
          value={stats.bestPlace ? `${stats.bestPlace}` : "—"}
          hint={
            stats.points
              ? `${stats.points} ${pluralRu(stats.points, ["очко", "очка", "очков"])} рейтинга`
              : "Пока без очков"
          }
        />
      </div>

      {me.upcomingRegistrations.length > 0 ? (
        <UpcomingList registrations={me.upcomingRegistrations} title="Ближайшие записи" />
      ) : null}

      <section>
        <SectionHeader
          title="История турниров"
          subtitle="Последние результаты и набранные очки"
        />
        <ResultsList results={me.recentResults} />
      </section>

      <Card variant="default" padding="lg">
        <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-[-0.02em]">
          <ShieldCheck className="size-4 text-gold-400" />
          Данные участника
        </h2>
        <dl className="mt-3 space-y-2.5 text-[12px]">
          <Row
            icon={<CalendarDays className="size-3.5" />}
            label="Дата рождения"
            value={user.birthDate ? formatBirthDate(user.birthDate) : "—"}
          />
          <Row
            icon={<Phone className="size-3.5" />}
            label="Телефон"
            value={user.phone ?? "не указан"}
          />
          <Row
            icon={<BadgeCheck className="size-3.5" />}
            label="Согласие 152-ФЗ"
            value={user.consentAt ? formatDate(user.consentAt) : "—"}
          />
          <Row
            icon={<Sparkles className="size-3.5" />}
            label="В федерации с"
            value={formatDate(user.createdAt)}
          />
        </dl>
        <p className="mt-3 border-t border-line/70 pt-3 text-[10.5px] leading-relaxed text-muted/60">
          Данные используются только для регистрации на турниры и ведения
          статистики федерации. Изменить профиль можно через организаторов.
        </p>
      </Card>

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
                Пользователи и управление турнирами
              </p>
            </div>
            <ChevronRight className="size-4 text-gold-300" />
          </Card>
        </Link>
      ) : null}

      <button
        type="button"
        onClick={() => openExternalLink(BRAND.supportUrl)}
        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-line bg-white/[0.03] py-3 text-[12px] font-semibold text-muted transition-colors hover:text-cream"
      >
        Связаться с федерацией
        <ChevronRight className="size-3.5" />
      </button>

      <p className="pb-2 text-center text-[10px] uppercase tracking-[0.18em] text-muted/50">
        {BRAND.name}
      </p>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/40 pb-2 last:border-0 last:pb-0">
      <dt className="flex items-center gap-2 text-muted">
        {icon}
        {label}
      </dt>
      <dd className="font-medium text-cream">{value}</dd>
    </div>
  );
}

function InfoCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface/80 p-3.5">
      <span className="grid size-8 place-items-center rounded-xl border border-line bg-white/[0.04] text-gold-300">
        {icon}
      </span>
      <p className="tnum mt-2 text-[20px] font-bold leading-none text-cream">{value}</p>
      <p className="mt-1 text-[11px] text-muted">{label}</p>
      <p className="mt-0.5 text-[10px] text-muted/60">{hint}</p>
    </div>
  );
}
