"use client";

import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";
import {
  Ban,
  ChevronRight,
  ShieldCheck,
  ShieldMinus,
  ShieldPlus,
  ShieldX,
  UserRound,
} from "lucide-react";

import { useAuth } from "@/features/auth-telegram/model/auth-context";
import { AdminOnly } from "@/features/admin-access/ui/admin-only";
import type { AdminUserDetails } from "@/entities/user/model/types";
import { UserStatusBadge } from "@/entities/user/ui/user-status-badge";
import { apiPost, getErrorMessage } from "@/shared/api/client";
import { useApiQuery } from "@/shared/api/use-query";
import { formatBirthDate, formatDate } from "@/shared/lib/format/date";
import { formatNumber } from "@/shared/lib/format/money";
import { hapticNotification } from "@/shared/lib/telegram/webapp";
import { Avatar } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Alert, EmptyState, Skeleton } from "@/shared/ui/feedback";
import { Textarea } from "@/shared/ui/input";
import { BackLink, PageHeading } from "@/shared/ui/page-heading";
import { Sheet } from "@/shared/ui/sheet";
import { useToast } from "@/shared/ui/toast";
import { ResultsList } from "@/widgets/user-results/ui/results-list";
import { UpcomingList } from "@/widgets/upcoming-registrations/ui/upcoming-list";

export function AdminUserView() {
  return (
    <AdminOnly>
      <AdminUserDetailsScreen />
    </AdminOnly>
  );
}

function AdminUserDetailsScreen() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const query = useApiQuery<AdminUserDetails>(id ? `/api/admin/users/${id}` : null);
  const { me } = useAuth();
  const { toast } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [roleSaving, setRoleSaving] = useState(false);

  const data = query.data;
  const user = data?.user;
  const isBlocked = user?.status === "blocked";
  const isSelf = Boolean(user && me?.user.id === user.id);

  async function toggleBlock() {
    if (!user) return;
    setSaving(true);
    try {
      await apiPost(`/api/admin/users/${user.id}/block`, {
        blocked: !isBlocked,
        reason: isBlocked ? null : reason.trim() || null,
      });
      hapticNotification("success");
      toast(isBlocked ? "Доступ восстановлен" : "Пользователь заблокирован", "success");
      setSheetOpen(false);
      setReason("");
      await query.reload();
    } catch (error) {
      hapticNotification("error");
      toast(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleRole() {
    if (!user) return;
    setRoleSaving(true);
    try {
      const nextRole = user.role === "admin" ? "member" : "admin";
      await apiPost(`/api/admin/users/${user.id}/role`, { role: nextRole });
      hapticNotification("success");
      toast(
        nextRole === "admin"
          ? "Назначен администратором"
          : "Права администратора сняты",
        "success",
      );
      await query.reload();
    } catch (error) {
      hapticNotification("error");
      toast(getErrorMessage(error), "error");
    } finally {
      setRoleSaving(false);
    }
  }

  if (query.loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-7 w-24 rounded-full" />
        <Skeleton className="h-52 rounded-3xl" />
        <Skeleton className="h-32 rounded-3xl" />
      </div>
    );
  }

  if (query.error || !data || !user) {
    return (
      <div className="space-y-4">
        <BackLink href="/admin" label="К админ-панели" />
        <EmptyState
          icon={UserRound}
          title="Пользователь не найден"
          description={query.error ?? "Возможно, запись была удалена."}
        />
      </div>
    );
  }

  return (
    <div className="animate-fade space-y-4 pb-6">
      <BackLink href="/admin" label="К админ-панели" />
      <PageHeading
        title="Профиль участника"
        subtitle="Данные, статистика и управление доступом"
        icon={UserRound}
      />

      <Card variant="elevated" padding="lg">
        <div className="flex items-start gap-3.5">
          <Avatar
            name={user.fullName ?? user.firstName ?? "Участник"}
            photoUrl={user.photoUrl}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-[18px] font-bold leading-tight tracking-[-0.02em]">
              {user.fullName ?? user.firstName ?? "Без имени"}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {user.username ? `@${user.username}` : "Telegram-профиль"} · ID{" "}
              {user.telegramId}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <UserStatusBadge status={user.status} />
              {user.role === "admin" ? (
                <Badge tone="gold" icon={<ShieldCheck className="size-3" />}>
                  Администратор
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-line/70 pt-4 text-[11.5px]">
          <Info label="Дата рождения" value={user.birthDate ? formatBirthDate(user.birthDate) : "—"} />
          <Info label="Телефон" value={user.phone ?? "—"} />
          <Info label="Согласие" value={user.consentAt ? formatDate(user.consentAt) : "нет"} />
          <Info label="В федерации с" value={formatDate(user.createdAt)} />
        </dl>

        {isBlocked ? (
          <div className="mt-3 rounded-2xl border border-lose/25 bg-lose/10 p-3 text-[11.5px] text-lose">
            Заблокирован {user.blockedAt ? formatDate(user.blockedAt) : ""}
            {user.blockReason ? ` · ${user.blockReason}` : ""}
          </div>
        ) : null}

        <div className="mt-4 flex gap-2">
          <Button
            variant={isBlocked ? "success" : "danger"}
            fullWidth
            icon={isBlocked ? <ShieldCheck className="size-4" /> : <Ban className="size-4" />}
            onClick={() => setSheetOpen(true)}
          >
            {isBlocked ? "Разблокировать" : "Заблокировать"}
          </Button>
        </div>
      </Card>

      <Card variant="default" padding="lg">
        <div className="flex items-center gap-2 text-[13px] font-bold">
          <ShieldCheck className="size-4 text-gold-400" />
          Права доступа
        </div>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
          {user.role === "admin"
            ? "Администратор: управляет турнирами, участниками и правами доступа."
            : "Участник: регистрируется на турниры и видит свою статистику."}
        </p>
        <Button
          className="mt-3"
          fullWidth
          variant={user.role === "admin" ? "danger" : "success"}
          loading={roleSaving}
          disabled={isSelf}
          icon={
            user.role === "admin" ? (
              <ShieldMinus className="size-4" />
            ) : (
              <ShieldPlus className="size-4" />
            )
          }
          onClick={() => void toggleRole()}
        >
          {isSelf
            ? "Это вы — роль изменить нельзя"
            : user.role === "admin"
              ? "Снять права администратора"
              : "Назначить администратором"}
        </Button>
      </Card>

      <div className="grid grid-cols-2 gap-2.5">
        <Stat icon={<UserRound className="size-4" />} label="Игр" value={String(data.stats.played)} />
        <Stat icon={<ShieldCheck className="size-4" />} label="Побед" value={String(data.stats.wins)} />
        <Stat label="Очки рейтинга" value={String(data.stats.points)} />
        <Stat label="Лучший стек" value={formatNumber(data.stats.bestStack)} />
      </div>

      {data.registrations.length > 0 ? (
        <UpcomingList
          registrations={data.registrations}
          title="Активные регистрации"
        />
      ) : null}

      <ResultsList
        results={data.results}
        title="Результаты участника"
        emptyText="Участник ещё не сыграл ни одного турнира."
      />

      {query.error ? <Alert tone="error">{query.error}</Alert> : null}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={isBlocked ? "Восстановить доступ?" : "Заблокировать участника?"}
        description={
          isBlocked
            ? "Пользователь снова сможет открывать приложение и регистрироваться на турниры."
            : "Пользователь потеряет доступ к приложению и регистрации на турниры."
        }
        footer={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setSheetOpen(false)}
            >
              Отмена
            </Button>
            <Button
              variant={isBlocked ? "success" : "danger"}
              className="flex-1"
              loading={saving}
              icon={isBlocked ? <ShieldCheck className="size-4" /> : <ShieldX className="size-4" />}
              onClick={() => void toggleBlock()}
            >
              {isBlocked ? "Восстановить" : "Заблокировать"}
            </Button>
          </div>
        }
      >
        {isBlocked ? (
          <p className="pb-2 text-[12.5px] leading-relaxed text-muted">
            Причина блокировки: {user.blockReason ?? "не указана"}.
          </p>
        ) : (
          <div className="space-y-2 pb-2">
            <p className="text-[12px] text-muted">Причина (необязательно)</p>
            <Textarea
              placeholder="Например: нарушение турнирного регламента"
              value={reason}
              maxLength={300}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
        )}
      </Sheet>

      <div className="flex items-center justify-center gap-1 text-[10px] text-muted/50">
        <ChevronRight className="size-3 rotate-180" />
        Изменения применяются сразу
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[9.5px] uppercase tracking-[0.12em] text-muted/70">{label}</dt>
      <dd className="mt-0.5 font-medium text-cream">{value}</dd>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon?: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface/80 p-3.5">
      {icon ? <span className="text-gold-300">{icon}</span> : null}
      <p className="tnum mt-1.5 text-[18px] font-bold leading-none">{value}</p>
      <p className="mt-1 text-[10.5px] text-muted">{label}</p>
    </div>
  );
}
