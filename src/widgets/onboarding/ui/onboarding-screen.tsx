"use client";

import { useMemo, useState } from "react";
import {
  Cake,
  CheckCircle2,
  IdCard,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { useAuth } from "@/features/auth-telegram/model/auth-context";
import { onboardingSchema } from "@/entities/user/model/schema";
import { BRAND } from "@/shared/config/app";
import { apiGet, apiPost, getErrorMessage } from "@/shared/api/client";
import { cn } from "@/shared/lib/cn";
import { requestTelegramContact } from "@/shared/lib/telegram/webapp";
import type { MeResponse } from "@/entities/user/model/types";
import { Alert } from "@/shared/ui/feedback";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Checkbox, Field, Input } from "@/shared/ui/input";
import { Logo } from "@/shared/ui/logo";
import { useToast } from "@/shared/ui/toast";

const STEPS = ["Анонс турнира", "Регистрация", "Взнос", "Игра"];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function OnboardingScreen() {
  const { me, applyMe, refresh } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(me?.user.fullName ?? "");
  const [birthDate, setBirthDate] = useState(me?.user.birthDate ?? "");
  const [phone, setPhone] = useState(me?.user.phone ?? "");
  const [consent, setConsent] = useState(Boolean(me?.user.consentAt));
  const [loading, setLoading] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const maxBirthDate = useMemo(() => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 18);
    return date.toISOString().slice(0, 10);
  }, []);

  async function handleRequestPhone() {
    setPhoneBusy(true);
    try {
      const result = await requestTelegramContact();

      if (result === "unavailable") {
        toast("Передача номера доступна только в приложении Telegram", "info");
        return;
      }
      if (result === "cancelled") {
        toast("Номер не передан", "info");
        return;
      }

      toast("Номер отправлен — обновляем профиль", "info");

      // Бот получает контакт отдельным сообщением и сохраняет его в базу.
      // Забираем номер из профиля, пока он не появится.
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await sleep(700);
        try {
          const response = await apiGet<MeResponse>("/api/me");
          if (response.user.phone) {
            applyMe(response);
            setPhone(response.user.phone);
            toast("Телефон получен из Telegram", "success");
            return;
          }
        } catch {
          // Профиль может быть недоступен пару секунд — пробуем ещё раз.
        }
      }

      toast("Не удалось получить номер. Введите его вручную.", "error");
    } finally {
      setPhoneBusy(false);
    }
  }

  async function handleSubmit() {
    setError(null);
    setFieldErrors({});

    const parsed = onboardingSchema.safeParse({
      fullName,
      birthDate,
      phone,
      consent,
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

    setLoading(true);
    try {
      const response = await apiPost<MeResponse>("/api/onboarding", parsed.data);
      applyMe(response);
      toast("Регистрация завершена. Добро пожаловать!", "success");
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-bg min-h-dvh px-4 pb-10 pt-6">
      <div className="mx-auto w-full max-w-[520px]">
        <div className="flex items-center gap-3">
          <Logo size="lg" />
          <div>
            <p className="text-[18px] font-bold tracking-[-0.02em]">
              Знакомство
            </p>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">
              {BRAND.shortName}
            </p>
          </div>
        </div>

        <h1 className="mt-7 text-[30px] font-bold leading-[1.08] tracking-[-0.04em]">
          Давайте
          <br />
          <span className="text-gold-gradient">познакомимся</span>
        </h1>
        <p className="mt-3 max-w-[400px] text-[13.5px] leading-relaxed text-muted">
          Заполните профиль один раз — он понадобится для регистрации на турниры
          и ведения статистики федерации.
        </p>

        <Card variant="elevated" padding="lg" className="mt-6 space-y-4">
          <Field
            label="ФИО"
            hint="как в документах"
            htmlFor="fullName"
            error={fieldErrors.fullName}
          >
            <div className="relative">
              <IdCard className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
              <Input
                id="fullName"
                className="pl-10"
                placeholder="Иванов Иван Иванович"
                autoComplete="name"
                value={fullName}
                invalid={Boolean(fieldErrors.fullName)}
                onChange={(event) => setFullName(event.target.value)}
              />
            </div>
          </Field>

          <Field
            label="Дата рождения"
            hint="18+"
            htmlFor="birthDate"
            error={fieldErrors.birthDate}
          >
            <div className="relative">
              <Cake className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
              <Input
                id="birthDate"
                type="date"
                className="pl-10"
                max={maxBirthDate}
                value={birthDate}
                invalid={Boolean(fieldErrors.birthDate)}
                onChange={(event) => setBirthDate(event.target.value)}
              />
            </div>
          </Field>

          <Field label="Телефон" hint="необязательно" htmlFor="phone">
            <div className="relative">
              <Phone className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
              <Input
                id="phone"
                type="tel"
                className="pl-10"
                placeholder="+7 (921) 000-00-00"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </div>
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              loading={phoneBusy}
              disabled={loading}
              icon={<Phone className="size-3.5" />}
              onClick={() => void handleRequestPhone()}
            >
              Получить номер из Telegram
            </Button>
          </Field>

          <Checkbox checked={consent} onChange={setConsent}>
            Я согласен на обработку персональных данных в соответствии с
            Федеральным законом №152-ФЗ и подтверждаю, что мне исполнилось{" "}
            {BRAND.minAge} лет.
          </Checkbox>

          {error ? <Alert tone="error">{error}</Alert> : null}

          <Button
            size="lg"
            fullWidth
            loading={loading}
            disabled={!consent}
            onClick={handleSubmit}
            icon={<ShieldCheck className="size-4" />}
          >
            Завершить регистрацию
          </Button>
        </Card>

        <Card className="mt-4" padding="md">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-cream">
            <Sparkles className="size-4 text-gold-300" />
            Как проходит турнир
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {STEPS.map((step, index) => (
              <div key={step} className="text-center">
                <div
                  className={cn(
                    "mx-auto grid size-7 place-items-center rounded-full border text-[11px] font-bold",
                    index === 0
                      ? "border-gold-400/40 bg-gold-400/15 text-gold-200"
                      : "border-line bg-white/[0.04] text-muted",
                  )}
                >
                  {index + 1}
                </div>
                <p className="mt-1.5 text-[10px] leading-tight text-muted">
                  {step}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <button
          type="button"
          onClick={() => void refresh()}
          className="mx-auto mt-4 flex items-center gap-1.5 text-[12px] text-muted transition-colors hover:text-cream"
        >
          <CheckCircle2 className="size-3.5" />
          Уже регистрировался в боте — обновить профиль
        </button>
      </div>
    </div>
  );
}
