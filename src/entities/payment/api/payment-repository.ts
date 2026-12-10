import "server-only";

import { randomUUID } from "node:crypto";

import { all, one, run } from "@/shared/lib/db/client";

import type {
  Payment,
  PaymentProviderName,
  PaymentStatus,
} from "../model/types";

interface PaymentRow {
  id: string;
  user_id: string;
  tournament_id: string;
  registration_id: string;
  amount: number;
  provider: PaymentProviderName;
  provider_payment_id: string | null;
  status: PaymentStatus;
  confirmation_url: string | null;
  created_at: string;
  paid_at: string | null;
}

function mapPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    userId: row.user_id,
    tournamentId: row.tournament_id,
    registrationId: row.registration_id,
    amount: row.amount,
    provider: row.provider,
    providerPaymentId: row.provider_payment_id,
    status: row.status,
    confirmationUrl: row.confirmation_url,
    createdAt: row.created_at,
    paidAt: row.paid_at,
  };
}

export function createPaymentRecord(input: {
  userId: string;
  tournamentId: string;
  registrationId: string;
  amount: number;
  provider: PaymentProviderName;
}): Payment {
  const id = `pay_${randomUUID()}`;
  run(
    `INSERT INTO payments (
       id, user_id, tournament_id, registration_id, amount, provider,
       status, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
    [
      id,
      input.userId,
      input.tournamentId,
      input.registrationId,
      input.amount,
      input.provider,
      new Date().toISOString(),
    ],
  );
  return findPaymentById(id)!;
}

export function findPaymentById(id: string): Payment | null {
  const row = one<PaymentRow>("SELECT * FROM payments WHERE id = ?", [id]);
  return row ? mapPayment(row) : null;
}

export function findPaymentByProviderId(
  provider: PaymentProviderName,
  providerPaymentId: string,
): Payment | null {
  const row = one<PaymentRow>(
    "SELECT * FROM payments WHERE provider = ? AND provider_payment_id = ?",
    [provider, providerPaymentId],
  );
  return row ? mapPayment(row) : null;
}

export function findLatestPaymentForRegistration(
  registrationId: string,
): Payment | null {
  const row = one<PaymentRow>(
    `SELECT * FROM payments WHERE registration_id = ?
     ORDER BY created_at DESC LIMIT 1`,
    [registrationId],
  );
  return row ? mapPayment(row) : null;
}

export function findPendingPaymentForUser(
  tournamentId: string,
  userId: string,
): Payment | null {
  const row = one<PaymentRow>(
    `SELECT p.* FROM payments p
     JOIN registrations r ON r.id = p.registration_id
     WHERE p.tournament_id = ? AND p.user_id = ?
       AND p.status = 'pending' AND r.status = 'pending_payment'
     ORDER BY p.created_at DESC LIMIT 1`,
    [tournamentId, userId],
  );
  return row ? mapPayment(row) : null;
}

export function updatePaymentProviderData(
  id: string,
  data: { providerPaymentId: string; confirmationUrl: string | null },
) {
  run(
    "UPDATE payments SET provider_payment_id = ?, confirmation_url = ? WHERE id = ?",
    [data.providerPaymentId, data.confirmationUrl, id],
  );
}

export function markPaymentPaid(id: string) {
  const now = new Date().toISOString();
  run("UPDATE payments SET status = 'paid', paid_at = ? WHERE id = ?", [
    now,
    id,
  ]);
}

export function markPaymentFailed(id: string) {
  run("UPDATE payments SET status = 'failed' WHERE id = ?", [id]);
}

export function listPaymentsForTournament(tournamentId: string): Payment[] {
  const rows = all<PaymentRow>(
    "SELECT * FROM payments WHERE tournament_id = ? ORDER BY created_at DESC",
    [tournamentId],
  );
  return rows.map(mapPayment);
}
