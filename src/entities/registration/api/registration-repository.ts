import "server-only";

import { randomUUID } from "node:crypto";

import { all, one, run } from "@/shared/lib/db/client";

import type { Registration, RegistrationStatus } from "../model/types";

interface RegistrationRow {
  id: string;
  tournament_id: string;
  user_id: string;
  status: RegistrationStatus;
  payment_id: string | null;
  created_at: string;
  confirmed_at: string | null;
}

function mapRegistration(row: RegistrationRow): Registration {
  return {
    id: row.id,
    tournamentId: row.tournament_id,
    userId: row.user_id,
    status: row.status,
    paymentId: row.payment_id,
    createdAt: row.created_at,
    confirmedAt: row.confirmed_at,
  };
}

export function findRegistration(
  tournamentId: string,
  userId: string,
): Registration | null {
  const row = one<RegistrationRow>(
    "SELECT * FROM registrations WHERE tournament_id = ? AND user_id = ?",
    [tournamentId, userId],
  );
  return row ? mapRegistration(row) : null;
}

export function findRegistrationById(id: string): Registration | null {
  const row = one<RegistrationRow>("SELECT * FROM registrations WHERE id = ?", [
    id,
  ]);
  return row ? mapRegistration(row) : null;
}

export function upsertRegistration(input: {
  tournamentId: string;
  userId: string;
  status: RegistrationStatus;
  paymentId?: string | null;
}): Registration {
  const existing = findRegistration(input.tournamentId, input.userId);
  const now = new Date().toISOString();

  if (existing) {
    run(
      `UPDATE registrations
       SET status = ?, payment_id = ?, updated_at = ?, cancelled_at = NULL,
           confirmed_at = CASE WHEN ? = 'confirmed' THEN ? ELSE confirmed_at END
       WHERE id = ?`,
      [
        input.status,
        input.paymentId ?? null,
        now,
        input.status,
        now,
        existing.id,
      ],
    );
    return findRegistrationById(existing.id)!;
  }

  const id = `reg_${randomUUID()}`;
  run(
    `INSERT INTO registrations (
       id, tournament_id, user_id, status, payment_id, created_at, updated_at, confirmed_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.tournamentId,
      input.userId,
      input.status,
      input.paymentId ?? null,
      now,
      now,
      input.status === "confirmed" ? now : null,
    ],
  );
  return findRegistrationById(id)!;
}

export function setRegistrationStatus(
  id: string,
  status: RegistrationStatus,
  paymentId?: string | null,
) {
  const now = new Date().toISOString();
  run(
    `UPDATE registrations
     SET status = ?, payment_id = COALESCE(?, payment_id), updated_at = ?,
         confirmed_at = CASE WHEN ? = 'confirmed' THEN ? ELSE confirmed_at END,
         cancelled_at = CASE WHEN ? = 'cancelled' THEN ? ELSE NULL END
     WHERE id = ?`,
    [status, paymentId ?? null, now, status, now, status, now, id],
  );
}

export function attachPayment(registrationId: string, paymentId: string) {
  run("UPDATE registrations SET payment_id = ?, updated_at = ? WHERE id = ?", [
    paymentId,
    new Date().toISOString(),
    registrationId,
  ]);
}

export function countOccupiedSeats(tournamentId: string) {
  const row = one<{ count: number }>(
    `SELECT COUNT(*) AS count FROM registrations
     WHERE tournament_id = ? AND status IN ('confirmed', 'pending_payment')`,
    [tournamentId],
  );
  return Number(row?.count ?? 0);
}

export function findNextWaitlistRegistration(
  tournamentId: string,
): Registration | null {
  const row = one<RegistrationRow>(
    `SELECT * FROM registrations
     WHERE tournament_id = ? AND status = 'waitlist'
     ORDER BY created_at ASC
     LIMIT 1`,
    [tournamentId],
  );
  return row ? mapRegistration(row) : null;
}

export function listConfirmedParticipants(tournamentId: string) {
  return all<{
    user_id: string;
    registration_id: string;
  }>(
    `SELECT user_id, id AS registration_id FROM registrations
     WHERE tournament_id = ? AND status = 'confirmed'
     ORDER BY created_at ASC`,
    [tournamentId],
  );
}
