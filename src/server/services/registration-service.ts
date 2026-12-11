import "server-only";

import { HttpError } from "@/shared/api/server";
import {
  attachPayment,
  countOccupiedSeats,
  findNextWaitlistRegistration,
  findRegistration,
  findRegistrationById,
  setRegistrationStatus,
  upsertRegistration,
} from "@/entities/registration/api/registration-repository";
import {
  createPaymentRecord,
  findLatestPaymentForRegistration,
  findPaymentById,
  markPaymentFailed,
  markPaymentPaid,
  updatePaymentProviderData,
} from "@/entities/payment/api/payment-repository";
import { getPaymentUrl } from "@/entities/payment/api/payment-settings";
import type { Payment } from "@/entities/payment/model/types";
import type { Registration } from "@/entities/registration/model/types";
import {
  findTournamentById,
  listTournaments,
} from "@/entities/tournament/api/tournament-repository";
import {
  canCancelRegistration,
  type TournamentSummary,
} from "@/entities/tournament/model/types";
import { findUserById } from "@/entities/user/api/user-repository";
import type { User } from "@/entities/user/model/types";
import { isOnboarded } from "@/entities/user/model/types";
import { ENTRY_FEE } from "@/shared/config/app";
import {
  getAppUrl,
  getPaymentProvider,
} from "@/server/payments/provider";
import {
  notifyRegistrationCancelled,
  notifyRegistrationConfirmed,
  notifyWaitlistPromoted,
} from "@/server/bot/notifications";

export interface RegistrationResult {
  registration: Registration;
  payment: Payment | null;
  waitlisted: boolean;
}

async function createPaymentForRegistration(
  user: User,
  tournament: TournamentSummary,
  registration: Registration,
): Promise<Payment> {
  const provider = getPaymentProvider();
  const returnUrl = `${getAppUrl()}/tournaments/${tournament.id}`;

  const record = createPaymentRecord({
    userId: user.id,
    tournamentId: tournament.id,
    registrationId: registration.id,
    amount: ENTRY_FEE,
    provider: provider.name,
  });

  try {
    const providerPayment = await provider.createPayment({
      paymentId: record.id,
      amount: ENTRY_FEE,
      description: `Взнос за турнир ${tournament.title}`,
      returnUrl,
      metadata: {
        tournamentId: tournament.id,
        userId: user.id,
      },
    });

    updatePaymentProviderData(record.id, {
      providerPaymentId: providerPayment.providerPaymentId,
      confirmationUrl: providerPayment.confirmationUrl,
    });
    attachPayment(registration.id, record.id);

    return findPaymentById(record.id)!;
  } catch (error) {
    markPaymentFailed(record.id);
    throw error;
  }
}

export async function registerForTournament(
  user: User,
  tournamentId: string,
): Promise<RegistrationResult> {
  const tournament = findTournamentById(tournamentId, user.id);
  if (!tournament) {
    throw new HttpError(404, "Турнир не найден");
  }
  if (!isOnboarded(user)) {
    throw new HttpError(403, "Сначала завершите регистрацию в боте", "onboarding");
  }
  if (tournament.status !== "announced") {
    throw new HttpError(409, "Регистрация на этот турнир закрыта");
  }
  if (new Date(tournament.startsAt).getTime() <= Date.now()) {
    throw new HttpError(409, "Турнир уже начался");
  }

  const existing = findRegistration(tournamentId, user.id);

  if (existing?.status === "confirmed") {
    return {
      registration: existing,
      payment: findLatestPaymentForRegistration(existing.id),
      waitlisted: false,
    };
  }

  if (existing?.status === "waitlist") {
    return { registration: existing, payment: null, waitlisted: true };
  }

  if (existing?.status === "pending_payment") {
    const pending = findLatestPaymentForRegistration(existing.id);
    if (pending?.status === "pending") {
      // Ссылку могли поменять в админке после создания платежа.
      const url = getPaymentUrl();
      if (pending.confirmationUrl !== url) {
        updatePaymentProviderData(pending.id, {
          providerPaymentId: pending.providerPaymentId ?? `sbp_${pending.id}`,
          confirmationUrl: url,
        });
        return {
          registration: existing,
          payment: { ...pending, confirmationUrl: url },
          waitlisted: false,
        };
      }
      return { registration: existing, payment: pending, waitlisted: false };
    }
  }

  const occupied = countOccupiedSeats(tournament.id);
  const waitlisted = occupied >= tournament.maxPlayers;
  const status = waitlisted ? "waitlist" : "pending_payment";

  const registration = upsertRegistration({
    tournamentId,
    userId: user.id,
    status,
  });

  if (status === "waitlist") {
    return { registration, payment: null, waitlisted: true };
  }

  const payment = await createPaymentForRegistration(user, tournament, registration);
  return { registration, payment, waitlisted: false };
}

export async function cancelRegistration(user: User, tournamentId: string) {
  const tournament = findTournamentById(tournamentId, user.id);
  if (!tournament) throw new HttpError(404, "Турнир не найден");

  const registration = findRegistration(tournamentId, user.id);
  if (!registration || registration.status === "cancelled") {
    throw new HttpError(404, "Активная регистрация не найдена");
  }

  if (!canCancelRegistration(tournament)) {
    throw new HttpError(409, "Регистрация уже закрыта — свяжитесь с организатором");
  }

  const wasSeated =
    registration.status === "confirmed" || registration.status === "pending_payment";

  setRegistrationStatus(registration.id, "cancelled");

  const latestPayment = findLatestPaymentForRegistration(registration.id);
  if (latestPayment?.status === "pending") {
    markPaymentFailed(latestPayment.id);
  }

  let promotedUserId: string | null = null;

  if (wasSeated) {
    const next = findNextWaitlistRegistration(tournamentId);
    if (next) {
      const nextUser = findUserById(next.userId);
      if (nextUser) {
        const promotedRegistration = upsertRegistration({
          tournamentId,
          userId: next.userId,
          status: "pending_payment",
        });
        const payment = await createPaymentForRegistration(
          nextUser,
          tournament,
          promotedRegistration,
        );
        setRegistrationStatus(promotedRegistration.id, "pending_payment", payment.id);
        await notifyWaitlistPromoted(nextUser, tournament);
        promotedUserId = next.userId;
      }
    }
  }

  await notifyRegistrationCancelled(user, tournament);
  return { cancelled: true, promotedUserId };
}

export async function confirmPayment(paymentId: string) {
  const payment = findPaymentById(paymentId);
  if (!payment) throw new HttpError(404, "Платёж не найден");
  if (payment.status === "paid") return payment;

  const registration = findRegistrationById(payment.registrationId);
  if (!registration) throw new HttpError(404, "Регистрация не найдена");

  markPaymentPaid(payment.id);
  setRegistrationStatus(registration.id, "confirmed");

  const tournament = findTournamentById(payment.tournamentId);
  const user = findUserById(payment.userId);
  if (tournament && user) {
    await notifyRegistrationConfirmed(user, tournament);
  }

  return findPaymentById(payment.id)!;
}

export async function findUpcomingForUser(userId: string) {
  return listTournaments({ viewerId: userId, scope: "upcoming", limit: 5 });
}
