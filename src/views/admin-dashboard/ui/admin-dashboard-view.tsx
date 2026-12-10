"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ChevronRight,
  Coins,
  Plus,
  Search,
  ShieldCheck,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";

import { AdminOnly } from "@/features/admin-access/ui/admin-only";
import type { AdminUserListItem } from "@/entities/user/model/types";
import type { TournamentSummary } from "@/entities/tournament/model/types";
import { UserStatusBadge } from "@/entities/user/ui/user-status-badge";
import { TournamentStatusBadge } from "@/entities/tournament/ui/tournament-status-badge";
import { useApiQuery } from "@/shared/api/use-query";
import { formatDateTime, pluralRu } from "@/shared/lib/format/date";
import { formatMoney, formatNumber } from "@/shared/lib/format/money";
import { Avatar } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Alert, EmptyState, Skeleton } from "@/shared/ui/feedback";
import { Input } from "@/shared/ui/input";
import { PageHeading } from "@/shared/ui/page-heading";
import { Tabs } from "@/shared/ui/tabs";

type Tab = "users" | "tournaments";

export function AdminDashboardView() {
  return (
    <AdminOnly>
      <AdminDashboard />
    </AdminOnly>
  );
}

function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("users");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const usersQuery = useApiQuery<{ users: AdminUserListItem[] }>(
    tab === "users"
      ? `/api/admin/users${debounced ? `?query=${encodeURIComponent(debounced)}` : ""}`
      : null,
  );
  const tournamentsQuery = useApiQuery<{ tournaments: TournamentSummary[] }>(
    "/api/admin/tournaments",
  );

  const users = usersQuery.data?.users ?? [];
  const tournaments = tournamentsQuery.data?.tournaments ?? [];
  const blockedCount = users.filter((user) => user.status === "blocked").length;
  const runningCount = tournaments.filter(
    (tournament) => tournament.status === "running",
  ).length;

  return (
    <div className="animate-fade">
      <PageHeading
        title="Админ-панель"
        subtitle="Пользователи, блокировки и управление турнирами"
        icon={ShieldCheck}
        action={
          tab === "tournaments" ? (
            <Link href="/admin/tournaments/new">
              <Button size="sm" icon={<Plus className="size-3.5" />}>
                Турнир
              </Button>
            </Link>
          ) : null
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-2">
        <MiniStat
          icon={<Users className="size-3.5" />}
          value={usersQuery.data ? String(users.length) : "—"}
          label="участников"
        />
        <MiniStat
          icon={<ShieldCheck className="size-3.5" />}
          value={usersQuery.data ? String(blockedCount) : "—"}
          label="блокировок"
        />
        <MiniStat
          icon={<Trophy className="size-3.5" />}
          value={tournamentsQuery.data ? String(runningCount) : "—"}
          label="идёт игр"
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          {
            value: "users",
            label: "Участники",
            icon: <UserRound className="size-3.5" />,
            count: usersQuery.data?.users.length,
          },
          {
            value: "tournaments",
            label: "Турниры",
            icon: <Trophy className="size-3.5" />,
            count: tournamentsQuery.data?.tournaments.length,
          },
        ]}
      />

      {tab === "users" ? (
        <div className="mt-4 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
            <Input
              className="pl-10"
              placeholder="Поиск по ФИО или @username"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {usersQuery.loading ? (
            <div className="space-y-2">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : usersQuery.error ? (
            <Alert tone="error">{usersQuery.error}</Alert>
          ) : users.length === 0 ? (
            <EmptyState
              icon={UserRound}
              title={debounced ? "Никого не нашли" : "Участников пока нет"}
              description={
                debounced
                  ? "Попробуйте изменить запрос."
                  : "Пользователи появятся после первого запуска бота."
              }
            />
          ) : (
            <div className="space-y-2">
              {users.map((user) => (
                <Link
                  key={user.id}
                  href={`/admin/users/${user.id}`}
                  className="block transition-transform active:scale-[0.99]"
                >
                  <Card padding="sm" className="flex items-center gap-3">
                    <Avatar
                      name={user.fullName ?? user.firstName ?? "Участник"}
                      photoUrl={user.photoUrl}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-cream">
                        {user.fullName ?? user.firstName ?? "Без имени"}
                      </p>
                      <p className="mt-0.5 truncate text-[10.5px] text-muted">
                        {user.username ? `@${user.username}` : `ID ${user.telegramId}`} ·{" "}
                        {user.played} {pluralRu(user.played, ["игра", "игры", "игр"])} ·{" "}
                        {formatNumber(user.points)} очк.
                      </p>
                      <div className="mt-1.5">
                        <UserStatusBadge status={user.status} />
                      </div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted/40" />
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {tournamentsQuery.loading ? (
            <div className="space-y-2">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          ) : tournamentsQuery.error ? (
            <Alert tone="error">{tournamentsQuery.error}</Alert>
          ) : tournaments.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="Турниров пока нет"
              description="Создайте первый турнир — бот разошлёт анонс всем участникам."
              action={
                <Link href="/admin/tournaments/new">
                  <Button size="sm" icon={<Plus className="size-3.5" />}>
                    Создать турнир
                  </Button>
                </Link>
              }
            />
          ) : (
            tournaments.map((tournament) => (
              <Link
                key={tournament.id}
                href={`/admin/tournaments/${tournament.id}`}
                className="block transition-transform active:scale-[0.99]"
              >
                <Card padding="sm" className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.04] text-gold-300">
                    <Trophy className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-cream">
                      {tournament.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted">
                      {formatDateTime(tournament.startsAt)} МСК ·{" "}
                      {tournament.occupied}/{tournament.maxPlayers} мест
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <TournamentStatusBadge status={tournament.status} dot={false} />
                      <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                        <Coins className="size-3 text-gold-400" />
                        {formatMoney(tournament.buyIn)}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted/40" />
                </Card>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function MiniStat({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: string;
  label: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface/70 px-3 py-2.5">
      <span className="text-gold-400">{icon}</span>
      <p className="tnum mt-1.5 text-[18px] font-bold leading-none">{value}</p>
      <p className="mt-0.5 text-[10px] text-muted">{label}</p>
    </div>
  );
}
