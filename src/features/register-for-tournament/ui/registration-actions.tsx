"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Hourglass,
  LockKeyhole,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { useState } from "react";

import type { Payment } from "@/entities/payment/model/types";
import type { RegistrationResult } from "@/entities/registration/model/types";
import type { TournamentSummary } from "@/entities/tournament/model/types";
import {
  canCancelRegistration,
  isRegistrationOpen,
} from "@/entities/tournament/model/types";
import { apiDelete, apiPost, getErrorMessage } from "@/shared/api/client";
import { formatDateTime } from "@/shared/lib/format/date";
import { formatMoney } from "@/shared/lib/format/money";
import {
  hapticNotification,
  openExternalLink,
} from "@/shared/lib/telegram/webapp";
import { Button } from "@/shared/ui/button";
import { Alert } from "@/shared/ui/feedback";
import { Sheet } from "@/shared/ui/sheet";
import { useToast } from "@/shared/ui/toast";

interface RegistrationActionsProps {
  tournament: TournamentSummary;
  onRefresh: () => Promise<void> | void;
}

export function RegistrationActions({
  tournament,
  onRefresh,
}: RegistrationActionsProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [checkout, setCheckout] = useState<Payment | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  const registration = tournament.myRegistration;
  const open = isRegistrationOpen(tournament);
  const canCancel = canCancelRegistration(tournament);

  function openPaymentPage(payment: Payment) {
    if (!payment.confirmationUrl) {
      toast("Ссылка на оплату недоступна", "error");
      return;
    }
    openExternalLink(payment.confirmationUrl);
  }

  async function register() {
    setLoading(true);
    try {
      const result = await apiPost<RegistrationResult>(
        `/api/tournaments/${tournament.id}/registrations`,
      );

      if (result.waitlisted) {
        hapticNotification("warning");
        toast(
          "Вы в листе ожидания. Сообщим, если освободится место.",
          "success",
        );
        await onRefresh();
        return;
      }

      if (result.payment && result.payment.status === "pending") {
        setCheckout(result.payment);
      } else {
        hapticNotification("success");
        toast("Вы зарегистрированы на турнир", "success");
        await onRefresh();
      }
    } catch (error) {
      hapticNotification("error");
      toast(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }

  async function checkExternalPayment() {
    setLoading(true);
    try {
      await onRefresh();
      hapticNotification("success");
      toast("Статус оплаты обновлён", "success");
      setCheckout(null);
    } finally {
      setLoading(false);
    }
  }

  async function cancel() {
    setLoading(true);
    try {
      await apiDelete(`/api/tournaments/${tournament.id}/registrations`);
      hapticNotification("success");
      toast("Регистрация отменена", "success");
      setCancelOpen(false);
      await onRefresh();
    } catch (error) {
      hapticNotification("error");
      toast(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }

  if (tournament.status === "finished" || tournament.status === "cancelled") {
    return null;
  }

  const confirmed = registration?.status === "confirmed";
  const pending = registration?.status === "pending_payment";
  const waitlist = registration?.status === "waitlist";

  return (
    <>
      <div className='fixed inset-x-0 bottom-[var(--nav-height)] z-30'>
        <div className='glass border-t border-line/80'>
          <div className='mx-auto w-full max-w-[520px] px-4 pb-3 pt-3'>
            {confirmed ? (
              <div className='flex items-center gap-3'>
                <div className='flex flex-1 items-center gap-2.5'>
                  <span className='grid size-9 place-items-center rounded-full border border-win/30 bg-win/10 text-win'>
                    <CheckCircle2 className='size-4' />
                  </span>
                  <div>
                    <p className='text-[13px] font-semibold text-cream'>
                      Вы участвуете
                    </p>
                    <p className='text-[10.5px] text-muted'>
                      Место закреплено · взнос оплачен
                    </p>
                  </div>
                </div>
                {canCancel ? (
                  <Button
                    variant='ghost'
                    size='sm'
                    onClick={() => setCancelOpen(true)}
                  >
                    Отменить
                  </Button>
                ) : null}
              </div>
            ) : pending ? (
              <Button
                fullWidth
                size='lg'
                loading={loading}
                icon={<Ticket className='size-4' />}
                onClick={() => void register()}
              >
                Завершить регистрацию
              </Button>
            ) : waitlist ? (
              <div className='flex items-center gap-3'>
                <div className='flex flex-1 items-center gap-2.5'>
                  <span className='grid size-9 place-items-center rounded-full border border-info/30 bg-info/10 text-info'>
                    <Hourglass className='size-4' />
                  </span>
                  <div>
                    <p className='text-[13px] font-semibold text-cream'>
                      Лист ожидания
                    </p>
                    <p className='text-[10.5px] text-muted'>
                      Сообщим, если освободится место
                    </p>
                  </div>
                </div>
                {canCancel ? (
                  <Button
                    variant='ghost'
                    size='sm'
                    onClick={() => setCancelOpen(true)}
                  >
                    Выйти
                  </Button>
                ) : null}
              </div>
            ) : open ? (
              <Button
                fullWidth
                size='lg'
                loading={loading}
                icon={
                  tournament.isFull ? (
                    <Users className='size-4' />
                  ) : (
                    <Ticket className='size-4' />
                  )
                }
                onClick={() => void register()}
              >
                {tournament.isFull
                  ? "Встать в лист ожидания"
                  : "Зарегистрироваться"}
              </Button>
            ) : (
              <div className='flex items-center justify-center gap-2 rounded-2xl border border-line bg-white/[0.03] py-3.5 text-[12.5px] font-semibold text-muted'>
                <LockKeyhole className='size-4' />
                Регистрация закрыта
              </div>
            )}
          </div>
        </div>
      </div>

      <Sheet
        open={Boolean(checkout)}
        onClose={() => setCheckout(null)}
        title='Взнос за участие'
        description='Переведите взнос по ссылке СБП. Организатор подтвердит оплату.'
      >
        {checkout ? (
          <div className='space-y-4 pb-1'>
            <div className='rounded-2xl border border-line bg-white/[0.03] p-4'>
              <p className='text-[11px] uppercase tracking-[0.12em] text-muted'>
                Турнир
              </p>
              <p className='mt-1 text-[15px] font-bold leading-snug'>
                {tournament.title}
              </p>
              <div className='mt-2 flex items-center justify-between border-t border-line/70 pt-2 text-[12px] text-muted'>
                <span>{formatDateTime(tournament.startsAt)} МСК</span>
                <span className='tnum text-[18px] font-bold text-gold-200'>
                  {formatMoney(checkout.amount)}
                </span>
              </div>
            </div>

            <Alert tone='info'>
              После перевода нажмите «Я оплатил»: организатор сверит поступление
              и подтвердит ваше место в турнире.
            </Alert>

            <div className='flex items-center gap-2 text-[11px] text-muted'>
              <ShieldCheck className='size-3.5 text-win' />
              Оплата по защищённой ссылке СБП
            </div>

            <div className='space-y-2'>
              <Button
                fullWidth
                size='lg'
                icon={<ExternalLink className='size-4' />}
                onClick={() => openPaymentPage(checkout)}
              >
                Перейти к оплате
              </Button>
              <Button
                fullWidth
                variant='secondary'
                loading={loading}
                onClick={() => void checkExternalPayment()}
              >
                Я оплатил
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title='Отменить регистрацию?'
        description='Место освободится и может достаться участнику из листа ожидания.'
        footer={
          <div className='flex gap-2'>
            <Button
              variant='secondary'
              className='flex-1'
              onClick={() => setCancelOpen(false)}
            >
              Оставить
            </Button>
            <Button
              variant='danger'
              className='flex-1'
              loading={loading}
              onClick={() => void cancel()}
              icon={<AlertTriangle className='size-4' />}
            >
              Отменить
            </Button>
          </div>
        }
      >
        {confirmed ? (
          <p className='pb-2 text-[12.5px] leading-relaxed text-muted'>
            Если взнос уже оплачен, возврат средств согласуется с
            администратором федерации. Отменить регистрацию можно до начала
            турнира.
          </p>
        ) : (
          <div className='pb-2' />
        )}
      </Sheet>
    </>
  );
}
