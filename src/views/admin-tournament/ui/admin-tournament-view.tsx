"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Ban,
  CheckCircle2,
  Coins,
  ListOrdered,
  Play,
  Radio,
  Send,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";

import { AdminOnly } from "@/features/admin-access/ui/admin-only";
import type {
  AdminParticipant,
  AdminTournamentDetails,
  ResultRow,
  TournamentStatus,
} from "@/entities/tournament/model/types";
import { TournamentStatusBadge } from "@/entities/tournament/ui/tournament-status-badge";
import { RegistrationStatusBadge } from "@/entities/registration/ui/registration-status-badge";
import { PaymentStatusBadge } from "@/entities/payment/ui/payment-status-badge";
import { UserStatusBadge } from "@/entities/user/ui/user-status-badge";
import { apiDelete, apiPost, getErrorMessage } from "@/shared/api/client";
import { useApiQuery } from "@/shared/api/use-query";
import { BRAND, TOURNAMENT_STATUS_LABEL } from "@/shared/config/app";
import { formatDateTime } from "@/shared/lib/format/date";
import { formatMoney, formatNumber } from "@/shared/lib/format/money";
import { hapticNotification } from "@/shared/lib/telegram/webapp";
import { Alert, EmptyState, Skeleton } from "@/shared/ui/feedback";
import { Avatar } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { BackLink, PageHeading } from "@/shared/ui/page-heading";
import { SectionHeader } from "@/shared/ui/section-header";
import { Sheet } from "@/shared/ui/sheet";
import { useToast } from "@/shared/ui/toast";

const ACTIONS: Partial<
  Record<
    TournamentStatus,
    Array<{ status: TournamentStatus; label: string; variant: "primary" | "secondary" | "danger"; icon: ReactNode }>
  >
> = {
  announced: [
    {
      status: "running",
      label: "Начать игру",
      variant: "primary",
      icon: <Play className="size-4" />,
    },
    {
      status: "registration_closed",
      label: "Закрыть регистрацию",
      variant: "secondary",
      icon: <CheckCircle2 className="size-4" />,
    },
    {
      status: "cancelled",
      label: "Отменить турнир",
      variant: "danger",
      icon: <Ban className="size-4" />,
    },
  ],
  registration_closed: [
    {
      status: "running",
      label: "Начать игру",
      variant: "primary",
      icon: <Play className="size-4" />,
    },
    {
      status: "announced",
      label: "Открыть регистрацию",
      variant: "secondary",
      icon: <Users className="size-4" />,
    },
    {
      status: "cancelled",
      label: "Отменить турнир",
      variant: "danger",
      icon: <Ban className="size-4" />,
    },
  ],
  running: [
    {
      status: "finished",
      label: "Завершить и внести итоги",
      variant: "primary",
      icon: <Trophy className="size-4" />,
    },
    {
      status: "cancelled",
      label: "Отменить турнир",
      variant: "danger",
      icon: <Ban className="size-4" />,
    },
  ],
};

export function AdminTournamentView() {
  return (
    <AdminOnly>
      <AdminTournamentScreen />
    </AdminOnly>
  );
}

function AdminTournamentScreen() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const query = useApiQuery<AdminTournamentDetails>(
    id ? `/api/admin/tournaments/${id}` : null,
  );
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const data = query.data;
  const tournament = data?.tournament;
  const confirmed = useMemo(
    () =>
      (data?.participants ?? []).filter(
        (participant) => participant.registrationStatus === "confirmed",
      ),
    [data?.participants],
  );

  useEffect(() => {
    if (query.error) toast(query.error, "error");
  }, [query.error, toast]);

  async function changeStatus(status: TournamentStatus) {
    if (!tournament) return;
    setBusy(status);
    try {
      await apiPost(`/api/admin/tournaments/${tournament.id}/status`, { status });
      hapticNotification("success");
      toast(`Статус: ${TOURNAMENT_STATUS_LABEL[status]}`, "success");
      await query.reload();
    } catch (error) {
      hapticNotification("error");
      toast(getErrorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function resendAnnouncement() {
    if (!tournament) return;
    setBusy("notify");
    try {
      const result = await apiPost<{
        notification: { sent: number; failed: number; skipped: boolean };
      }>(`/api/admin/tournaments/${tournament.id}/notify`);
      hapticNotification("success");
      toast(
        result.notification.skipped
          ? "Бот не настроен — анонс не отправлен."
          : `Анонс отправлен: ${result.notification.sent}, ошибок: ${result.notification.failed}.`,
        result.notification.skipped ? "info" : "success",
      );
      await query.reload();
    } catch (error) {
      hapticNotification("error");
      toast(getErrorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  async function removeTournament() {
    if (!tournament) return;
    setDeleting(true);
    try {
      await apiDelete(`/api/admin/tournaments/${tournament.id}`);
      hapticNotification("success");
      toast("Турнир удалён", "success");
      router.push("/admin");
    } catch (error) {
      hapticNotification("error");
      toast(getErrorMessage(error), "error");
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  if (query.loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-7 w-28 rounded-full" />
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-40 rounded-3xl" />
      </div>
    );
  }

  if (query.error || !data || !tournament) {
    return (
      <div className="space-y-4">
        <BackLink href="/admin" label="К админ-панели" />
        <EmptyState
          icon={Trophy}
          title="Турнир не найден"
          description={query.error ?? "Возможно, турнир был удалён."}
        />
      </div>
    );
  }

  const actions = ACTIONS[tournament.status] ?? [];
  const canNotify =
    tournament.status === "announced" || tournament.status === "registration_closed";
  const canPublishResults = tournament.status === "running" || tournament.status === "finished";

  return (
    <div className="animate-fade space-y-4 pb-8">
      <BackLink href="/admin" label="К админ-панели" />
      <PageHeading
        title="Управление турниром"
        subtitle="Статус, анонс, участники и итоги"
        icon={Trophy}
      />

      <Card variant="elevated" padding="lg">
        <div className="flex flex-wrap items-center gap-1.5">
          <TournamentStatusBadge status={tournament.status} />
          <Badge tone="neutral" icon={<Coins className="size-3 text-gold-400" />}>
            {formatMoney(tournament.buyIn)}
          </Badge>
        </div>
        <h2 className="mt-2.5 text-[20px] font-bold leading-tight tracking-[-0.03em]">
          {tournament.title}
        </h2>
        <p className="mt-1 text-[11.5px] text-muted">
          {formatDateTime(tournament.startsAt)} МСК · {tournament.venue}
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Cell label="Занято" value={`${tournament.occupied}/${tournament.maxPlayers}`} />
          <Cell label="Лист ожидания" value={String(tournament.waitlistCount)} />
          <Cell
            label="Фишек в игре"
            value={formatNumber(confirmed.length * tournament.startingStack)}
          />
        </div>

        {actions.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {actions.map((action) => (
              <Button
                key={action.status}
                variant={action.variant}
                size="sm"
                icon={action.icon}
                loading={busy === action.status}
                disabled={Boolean(busy)}
                onClick={() => void changeStatus(action.status)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        ) : null}

        <div className="mt-2 flex flex-wrap gap-2">
          {canNotify ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<Send className="size-3.5" />}
              loading={busy === "notify"}
              disabled={Boolean(busy)}
              onClick={() => void resendAnnouncement()}
            >
              Отправить анонс ещё раз
            </Button>
          ) : null}
          {tournament.status === "running" ? (
            <Link href={`/tv/${tournament.id}`} target="_blank">
              <Button
                variant="secondary"
                size="sm"
                icon={<Radio className="size-3.5" />}
              >
                Игровой экран
              </Button>
            </Link>
          ) : null}
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="size-3.5" />}
            disabled={Boolean(busy)}
            onClick={() => setDeleteOpen(true)}
          >
            Удалить турнир
          </Button>
        </div>
      </Card>

      <section>
        <SectionHeader
          title="Участники"
          subtitle={`${confirmed.length} подтверждено из ${data.participants.length}`}
        />
        <Card variant="elevated" padding="none" className="overflow-hidden">
          {data.participants.length === 0 ? (
            <p className="px-4 py-5 text-[12px] text-muted">Пока никто не записался.</p>
          ) : (
            <div className="divide-y divide-line/50">
              {data.participants.map((participant) => (
                <ParticipantRow
                  key={participant.userId}
                  participant={participant}
                  onConfirmed={() => void query.reload()}
                />
              ))}
            </div>
          )}
        </Card>
      </section>

      {canPublishResults ? (
        <section>
          <SectionHeader
            title={data.results.length > 0 ? "Итоги турнира" : "Внести итоги"}
            subtitle={
              data.results.length > 0
                ? "Повторная публикация перезапишет результаты"
                : "Укажите фишки на финише — места и очки посчитаются автоматически"
            }
          />
          <ResultsEditor
            key={`${tournament.id}-${data.results.length}-${tournament.status}`}
            tournamentId={tournament.id}
            startingStack={tournament.startingStack}
            confirmed={confirmed}
            existing={data.results}
            onSaved={() => void query.reload()}
          />
        </section>
      ) : null}

      {data.results.length > 0 ? (
        <section>
          <SectionHeader title="Опубликованные результаты" />
          <Card variant="default" padding="none" className="overflow-hidden">
            <div className="divide-y divide-line/50">
              {data.results.map((result) => (
                <div
                  key={result.userId}
                  className="flex items-center gap-3 px-4 py-2.5 text-[12px]"
                >
                  <span className="tnum grid size-7 place-items-center rounded-lg border border-line bg-white/[0.03] text-[11px] font-bold text-muted">
                    {result.place}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-cream">
                    {result.fullName}
                  </span>
                  <span className="tnum text-gold-200">{formatNumber(result.chips)} фишек</span>
                  <span className="tnum w-12 text-right text-muted">+{result.points}</span>
                </div>
              ))}
            </div>
          </Card>
        </section>
      ) : null}

      <Sheet
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Удалить турнир?"
        description="Действие необратимо."
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteOpen(false)}
            >
              Оставить
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              onClick={() => void removeTournament()}
            >
              Удалить
            </Button>
          </div>
        }
      >
        <p className="text-[12.5px] leading-relaxed text-muted">
          Турнир «{tournament.title}» будет удалён вместе с регистрациями,
          платежами и результатами. Восстановить данные не получится.
        </p>
      </Sheet>

      <p className="text-center text-[10px] text-muted/50">{BRAND.name}</p>
    </div>
  );
}

function ParticipantRow({
  participant,
  onConfirmed,
}: {
  participant: AdminParticipant;
  onConfirmed: () => void;
}) {
  const { toast } = useToast();
  const [confirming, setConfirming] = useState(false);

  async function confirmPayment() {
    if (!participant.paymentId) return;
    setConfirming(true);
    try {
      await apiPost(`/api/admin/payments/${participant.paymentId}/confirm`);
      hapticNotification("success");
      toast(`Оплата подтверждена: ${participant.fullName}`, "success");
      onConfirmed();
    } catch (error) {
      hapticNotification("error");
      toast(getErrorMessage(error), "error");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="flex items-center gap-3 px-3.5 py-3">
      <Avatar
        name={participant.fullName}
        photoUrl={participant.photoUrl}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <Link
          href={`/admin/users/${participant.userId}`}
          className="flex items-center gap-1 truncate text-[12.5px] font-semibold text-cream hover:text-gold-200"
        >
          {participant.fullName}
          <ArrowUpRight className="size-3 shrink-0 text-muted/50" />
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <RegistrationStatusBadge status={participant.registrationStatus} short />
          {participant.paymentStatus ? (
            <PaymentStatusBadge status={participant.paymentStatus} />
          ) : null}
          {participant.userStatus === "blocked" ? (
            <UserStatusBadge status={participant.userStatus} />
          ) : null}
        </div>
      </div>
      {participant.paymentStatus === "pending" && participant.paymentId ? (
        <Button
          variant="success"
          size="sm"
          loading={confirming}
          onClick={() => void confirmPayment()}
        >
          Подтвердить
        </Button>
      ) : participant.place ? (
        <Badge tone={participant.place === 1 ? "gold" : "neutral"}>
          {participant.place} место
        </Badge>
      ) : null}
    </div>
  );
}

interface EditorRow {
  userId: string;
  fullName: string;
  included: boolean;
  chips: string;
}

function ResultsEditor({
  tournamentId,
  startingStack,
  confirmed,
  existing,
  onSaved,
}: {
  tournamentId: string;
  startingStack: number;
  confirmed: AdminParticipant[];
  existing: ResultRow[];
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [rows, setRows] = useState<EditorRow[]>(() =>
    confirmed.map((participant) => {
      const result = existing.find((item) => item.userId === participant.userId);
      return {
        userId: participant.userId,
        fullName: participant.fullName,
        included: existing.length === 0 || Boolean(result),
        chips: String(result?.chips ?? startingStack),
      };
    }),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const places = useMemo(() => {
    const ranked = rows
      .filter((row) => row.included)
      .map((row) => ({ userId: row.userId, chips: Number(row.chips) || 0 }))
      .sort((left, right) => right.chips - left.chips);
    return new Map(ranked.map((row, index) => [row.userId, index + 1]));
  }, [rows]);

  function update(userId: string, patch: Partial<EditorRow>) {
    setRows((current) =>
      current.map((row) => (row.userId === userId ? { ...row, ...patch } : row)),
    );
  }

  async function submit() {
    setError(null);
    const payload = rows
      .filter((row) => row.included)
      .map((row) => ({
        userId: row.userId,
        chips: Number(row.chips),
      }));

    if (payload.length === 0) {
      setError("Отметьте хотя бы одного участника");
      return;
    }

    setSaving(true);
    try {
      await apiPost(`/api/admin/tournaments/${tournamentId}/results`, {
        results: payload,
      });
      hapticNotification("success");
      toast("Результаты опубликованы, участникам отправлены уведомления", "success");
      onSaved();
    } catch (submitError) {
      hapticNotification("error");
      setError(getErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  if (confirmed.length === 0) {
    return (
      <Card variant="default" padding="md">
        <EmptyState
          icon={ListOrdered}
          title="Нет подтверждённых участников"
          description="Итоги можно внести после того, как игроки зарегистрируются и оплатят взнос."
        />
      </Card>
    );
  }

  return (
    <Card variant="elevated" padding="md" className="space-y-3">
      <div className="space-y-2">
        {rows.map((row) => (
          <div
            key={row.userId}
            className={
              row.included
                ? "rounded-2xl border border-gold-400/20 bg-gold-400/[0.05] p-2.5"
                : "rounded-2xl border border-line bg-white/[0.02] p-2.5 opacity-60"
            }
          >
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={row.included}
                onChange={(event) =>
                  update(row.userId, { included: event.target.checked })
                }
                className="size-4 accent-gold-400"
              />
              <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-cream">
                {row.fullName}
              </span>
              {row.included ? (
                <span className="tnum shrink-0 rounded-lg border border-gold-400/25 bg-gold-400/10 px-2 py-0.5 text-[10px] font-bold text-gold-200">
                  {places.get(row.userId) ?? "—"} место
                </span>
              ) : null}
            </label>
            {row.included ? (
              <label className="mt-2 block text-[9.5px] uppercase tracking-[0.1em] text-muted">
                Фишки на финише
                <Input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  className="mt-1 h-9 text-[13px]"
                  value={row.chips}
                  onChange={(event) =>
                    update(row.userId, { chips: event.target.value })
                  }
                />
              </label>
            ) : null}
          </div>
        ))}
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}

      <Button
        fullWidth
        loading={saving}
        icon={<Trophy className="size-4" />}
        onClick={() => void submit()}
      >
        Опубликовать итоги
      </Button>
    </Card>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-black/20 px-2 py-2">
      <p className="tnum text-[13px] font-bold text-cream">{value}</p>
      <p className="mt-0.5 text-[9px] uppercase tracking-[0.1em] text-muted">{label}</p>
    </div>
  );
}
