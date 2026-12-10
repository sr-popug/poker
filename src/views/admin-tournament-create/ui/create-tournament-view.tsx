"use client";

import {
  BellRing,
  CalendarDays,
  Coins,
  Layers,
  MapPin,
  Plus,
  Ticket,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  createTournamentSchema,
  type CreateTournamentInput,
} from "@/entities/tournament/model/schema";
import type { TournamentSummary } from "@/entities/tournament/model/types";
import { AdminOnly } from "@/features/admin-access/ui/admin-only";
import { apiPost, getErrorMessage } from "@/shared/api/client";
import {
  DEFAULT_STARTING_STACK,
  DEFAULT_VENUE,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from "@/shared/config/app";
import { mskInputToIso, toMskInputValue } from "@/shared/lib/format/date";
import { hapticNotification } from "@/shared/lib/telegram/webapp";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Alert } from "@/shared/ui/feedback";
import { Checkbox, Field, Input, Textarea } from "@/shared/ui/input";
import { BackLink, PageHeading } from "@/shared/ui/page-heading";
import { useToast } from "@/shared/ui/toast";

const BUY_IN_PRESETS = [0, 1000, 2000, 3000, 5000, 10000];

function defaultStartValue() {
  return `${toMskInputValue(new Date(Date.now() + 2 * 86_400_000).toISOString()).slice(0, 10)}T19:00`;
}

export function CreateTournamentView() {
  return (
    <AdminOnly>
      <CreateTournamentForm />
    </AdminOnly>
  );
}

function CreateTournamentForm() {
  const router = useRouter();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAtLocal, setStartsAtLocal] = useState(defaultStartValue);
  const [venue, setVenue] = useState(DEFAULT_VENUE);
  const [buyIn, setBuyIn] = useState("3000");
  const [maxPlayers, setMaxPlayers] = useState("27");
  const [startingStack, setStartingStack] = useState(
    String(DEFAULT_STARTING_STACK),
  );
  const [levelDurationMin, setLevelDurationMin] = useState("20");
  const [notify, setNotify] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const buyInNumber = Number(buyIn) || 0;

  async function handleSubmit() {
    setError(null);
    setFieldErrors({});

    let startsAt: string;
    try {
      startsAt = mskInputToIso(startsAtLocal);
    } catch {
      setFieldErrors({ startsAt: "Укажите дату и время турнира" });
      setError("Проверьте дату и время");
      return;
    }

    const parsed = createTournamentSchema.safeParse({
      title,
      description,
      startsAt,
      venue,
      buyIn: Number(buyIn) || 0,
      maxPlayers: Number(maxPlayers),
      startingStack: Number(startingStack),
      levelDurationMin: Number(levelDurationMin),
      notify,
    });

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        errors[key] ??= issue.message;
      }
      setFieldErrors(errors);
      setError("Проверьте заполнение полей");
      return;
    }

    setSaving(true);
    try {
      const result = await apiPost<{
        tournament: TournamentSummary;
        notification: { sent: number; failed: number; skipped: boolean };
      }>("/api/admin/tournaments", parsed.data satisfies CreateTournamentInput);

      hapticNotification("success");
      toast(
        result.notification.skipped
          ? "Турнир создан. Бот не настроен — анонс не отправлен."
          : `Турнир создан. Анонс отправлен: ${result.notification.sent}, ошибок: ${result.notification.failed}.`,
        result.notification.skipped ? "info" : "success",
      );
      router.push(`/admin/tournaments/${result.tournament.id}`);
    } catch (submitError) {
      hapticNotification("error");
      setError(getErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className='animate-fade space-y-4 pb-8'>
      <BackLink href='/admin' label='К админ-панели' />
      <PageHeading
        title='Новый турнир'
        subtitle='После создания бот разошлёт анонс участникам федерации'
        icon={Plus}
      />

      <Card variant='elevated' padding='lg' className='space-y-4'>
        <Field label='Название' htmlFor='title' error={fieldErrors.title}>
          <Input
            id='title'
            placeholder='Пятничный турнир 3K'
            value={title}
            maxLength={80}
            invalid={Boolean(fieldErrors.title)}
            onChange={event => setTitle(event.target.value)}
          />
        </Field>

        <Field
          label='Описание'
          hint='что важно знать игрокам'
          htmlFor='description'
          error={fieldErrors.description}
        >
          <Textarea
            id='description'
            placeholder='Формат, структура, поздняя регистрация, регламент…'
            value={description}
            maxLength={2000}
            invalid={Boolean(fieldErrors.description)}
            onChange={event => setDescription(event.target.value)}
          />
        </Field>

        <div className='grid grid-cols-2 gap-3'>
          <Field
            label='Дата и время'
            hint='МСК'
            htmlFor='startsAt'
            error={fieldErrors.startsAt}
          >
            <div className='relative'>
              <CalendarDays className='pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60' />
              <Input
                id='startsAt'
                type='datetime-local'
                className='pl-9 text-[13px]'
                value={startsAtLocal}
                invalid={Boolean(fieldErrors.startsAt)}
                onChange={event => setStartsAtLocal(event.target.value)}
              />
            </div>
          </Field>
          <Field label='Взнос, ₽' htmlFor='buyIn' error={fieldErrors.buyIn}>
            <div className='relative'>
              <Coins className='pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60' />
              <Input
                id='buyIn'
                type='number'
                inputMode='numeric'
                min={0}
                className='pl-9'
                value={buyIn}
                invalid={Boolean(fieldErrors.buyIn)}
                onChange={event => setBuyIn(event.target.value)}
              />
            </div>
          </Field>
        </div>

        <div className='flex flex-wrap gap-1.5'>
          {BUY_IN_PRESETS.map(preset => {
            const active = buyInNumber === preset;
            return (
              <button
                key={preset}
                type='button'
                onClick={() => setBuyIn(String(preset))}
                className={
                  active
                    ? "rounded-full border border-gold-400/40 bg-gold-400/15 px-3 py-1.5 text-[11px] font-semibold text-gold-200"
                    : "rounded-full border border-line bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold text-muted transition-colors hover:text-cream"
                }
              >
                {preset === 0
                  ? "Бесплатно"
                  : `${new Intl.NumberFormat("ru-RU").format(preset)} ₽`}
              </button>
            );
          })}
        </div>

        <Field
          label='Место проведения'
          htmlFor='venue'
          error={fieldErrors.venue}
        >
          <div className='relative'>
            <MapPin className='pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60' />
            <Input
              id='venue'
              className='pl-9'
              value={venue}
              maxLength={160}
              invalid={Boolean(fieldErrors.venue)}
              onChange={event => setVenue(event.target.value)}
            />
          </div>
        </Field>

        <div className='grid grid-cols-2 gap-3'>
          <Field
            label='Мест'
            hint={`${MIN_PLAYERS}–${MAX_PLAYERS}`}
            htmlFor='maxPlayers'
            error={fieldErrors.maxPlayers}
          >
            <div className='relative'>
              <Users className='pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60' />
              <Input
                id='maxPlayers'
                type='number'
                inputMode='numeric'
                min={MIN_PLAYERS}
                max={MAX_PLAYERS}
                className='pl-9'
                value={maxPlayers}
                invalid={Boolean(fieldErrors.maxPlayers)}
                onChange={event => setMaxPlayers(event.target.value)}
              />
            </div>
          </Field>
          <Field
            label='Стартовый стек'
            htmlFor='startingStack'
            error={fieldErrors.startingStack}
          >
            <div className='relative'>
              <Ticket className='pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60' />
              <Input
                id='startingStack'
                type='number'
                inputMode='numeric'
                className='pl-9'
                value={startingStack}
                invalid={Boolean(fieldErrors.startingStack)}
                onChange={event => setStartingStack(event.target.value)}
              />
            </div>
          </Field>
        </div>

        <Field
          label='Длительность уровня'
          hint='минут'
          htmlFor='levelDurationMin'
          error={fieldErrors.levelDurationMin}
        >
          <div className='relative'>
            <Layers className='pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60' />
            <Input
              id='levelDurationMin'
              type='number'
              inputMode='numeric'
              min={5}
              max={60}
              className='pl-9'
              value={levelDurationMin}
              invalid={Boolean(fieldErrors.levelDurationMin)}
              onChange={event => setLevelDurationMin(event.target.value)}
            />
          </div>
        </Field>

        <Checkbox checked={notify} onChange={setNotify}>
          <span className='flex items-center gap-1.5 font-medium text-cream'>
            <BellRing className='size-3.5 text-gold-300' />
            Отправить анонс всем участникам в Telegram
          </span>
          <span className='mt-1 block text-[11px] text-muted'>
            Рассылка уйдёт активным пользователям с согласием на обработку
            данных.
          </span>
        </Checkbox>

        {error ? <Alert tone='error'>{error}</Alert> : null}

        <Button
          size='lg'
          fullWidth
          loading={saving}
          icon={<Plus className='size-4' />}
          onClick={() => void handleSubmit()}
        >
          Создать турнир
        </Button>
      </Card>
    </div>
  );
}
