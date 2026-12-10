import "server-only";

import { randomUUID } from "node:crypto";

import { all, one, run } from "@/shared/lib/db/client";

import type {
  AdminParticipant,
  PublicParticipant,
  ResultRow,
  TournamentDetails,
  TournamentStatus,
  TournamentSummary,
} from "../model/types";

interface TournamentRow {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  venue: string;
  buy_in: number;
  max_players: number;
  starting_stack: number;
  level_duration_min: number;
  status: TournamentStatus;
  created_by: string | null;
  notified_at: string | null;
  created_at: string;
  occupied: number;
  waitlist_count: number;
  my_reg_id: string | null;
  my_reg_status:
    | "pending_payment"
    | "confirmed"
    | "waitlist"
    | "cancelled"
    | null;
  my_payment_id: string | null;
  my_payment_status: "pending" | "paid" | "failed" | "refunded" | null;
}

function mapTournament(row: TournamentRow): TournamentSummary {
  const occupied = Number(row.occupied);
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    startsAt: row.starts_at,
    venue: row.venue,
    buyIn: row.buy_in,
    maxPlayers: row.max_players,
    startingStack: row.starting_stack,
    levelDurationMin: row.level_duration_min,
    status: row.status,
    createdBy: row.created_by,
    notifiedAt: row.notified_at,
    createdAt: row.created_at,
    occupied,
    waitlistCount: Number(row.waitlist_count),
    seatsLeft: Math.max(0, row.max_players - occupied),
    isFull: occupied >= row.max_players,
    myRegistration:
      row.my_reg_id && row.my_reg_status
        ? {
            id: row.my_reg_id,
            status: row.my_reg_status,
            paymentId: row.my_payment_id,
            paymentStatus: row.my_payment_status,
          }
        : null,
  };
}

const SUMMARY_SELECT = `
  SELECT t.*,
    (SELECT COUNT(*) FROM registrations r
      WHERE r.tournament_id = t.id AND r.status IN ('confirmed', 'pending_payment')
    ) AS occupied,
    (SELECT COUNT(*) FROM registrations r
      WHERE r.tournament_id = t.id AND r.status = 'waitlist'
    ) AS waitlist_count,
    mr.id AS my_reg_id,
    mr.status AS my_reg_status,
    mr.payment_id AS my_payment_id,
    mp.status AS my_payment_status
  FROM tournaments t
  LEFT JOIN registrations mr ON mr.tournament_id = t.id AND mr.user_id = ?
  LEFT JOIN payments mp ON mp.id = mr.payment_id
`;

export type TournamentScope = "upcoming" | "past" | "all";

export function listTournaments(options: {
  viewerId?: string | null;
  scope?: TournamentScope;
  limit?: number;
  offset?: number;
}): TournamentSummary[] {
  const { viewerId = null, scope = "upcoming", limit = 50, offset = 0 } = options;
  const now = new Date().toISOString();
  const horizon = new Date(Date.now() - 6 * 3_600_000).toISOString();

  let where = "1 = 1";
  let order = "t.starts_at ASC";

  if (scope === "upcoming") {
    where = "t.status IN ('announced', 'registration_closed', 'running') AND t.starts_at >= ?";
    order = "t.starts_at ASC";
  } else if (scope === "past") {
    where =
      "(t.status IN ('finished', 'cancelled') OR (t.starts_at < ? AND t.status NOT IN ('announced', 'registration_closed')))";
    order = "t.starts_at DESC";
  } else {
    order = "t.starts_at DESC";
  }

  const params: Array<string | number | null> = [viewerId];
  if (scope === "upcoming") params.push(horizon);
  if (scope === "past") params.push(now);
  params.push(limit, offset);

  const rows = all<TournamentRow>(
    `${SUMMARY_SELECT} WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`,
    params,
  );
  return rows.map(mapTournament);
}

export function findTournamentById(
  id: string,
  viewerId: string | null = null,
): TournamentSummary | null {
  const row = one<TournamentRow>(`${SUMMARY_SELECT} WHERE t.id = ?`, [
    viewerId,
    id,
  ]);
  return row ? mapTournament(row) : null;
}

export function findTournamentDetails(
  id: string,
  viewerId: string | null,
): TournamentDetails | null {
  const tournament = findTournamentById(id, viewerId);
  if (!tournament) return null;

  return {
    tournament,
    participants: listParticipants(id).map(toPublicParticipant),
    results: listResults(id),
  };
}

export function listParticipants(
  tournamentId: string,
): AdminParticipant[] {
  const rows = all<{
    registration_id: string;
    registration_status: "pending_payment" | "confirmed" | "waitlist" | "cancelled";
    registered_at: string;
    payment_id: string | null;
    payment_status: "pending" | "paid" | "failed" | "refunded" | null;
    user_id: string;
    telegram_id: number;
    user_status: "new" | "active" | "blocked";
    full_name: string | null;
    first_name: string | null;
    username: string | null;
    photo_url: string | null;
    place: number | null;
    chips: number | null;
  }>(
    `SELECT reg.id AS registration_id, reg.status AS registration_status,
            reg.created_at AS registered_at, reg.payment_id,
            pay.status AS payment_status,
            u.id AS user_id, u.telegram_id, u.status AS user_status,
            u.full_name, u.first_name, u.username, u.photo_url,
            res.place, res.chips
     FROM registrations reg
     JOIN users u ON u.id = reg.user_id
     LEFT JOIN payments pay ON pay.id = reg.payment_id
     LEFT JOIN results res
       ON res.tournament_id = reg.tournament_id AND res.user_id = reg.user_id
     WHERE reg.tournament_id = ? AND reg.status != 'cancelled'
     ORDER BY
       CASE reg.status
         WHEN 'confirmed' THEN 0
         WHEN 'pending_payment' THEN 1
         ELSE 2
       END,
       reg.created_at ASC`,
    [tournamentId],
  );

  return rows.map((row) => ({
    userId: row.user_id,
    telegramId: row.telegram_id,
    fullName: row.full_name ?? row.first_name ?? row.username ?? "Участник",
    username: row.username,
    photoUrl: row.photo_url,
    userStatus: row.user_status,
    registrationStatus: row.registration_status,
    paymentStatus: row.payment_status,
    paymentId: row.payment_id,
    registeredAt: row.registered_at,
    place: row.place,
    chips: row.chips,
  }));
}

function toPublicParticipant(participant: AdminParticipant): PublicParticipant {
  return {
    userId: participant.userId,
    fullName: participant.fullName,
    username: participant.username,
    photoUrl: participant.photoUrl,
    registrationStatus: participant.registrationStatus,
    place: participant.place,
    chips: participant.chips,
  };
}

export function listResults(tournamentId: string): ResultRow[] {
  const rows = all<{
    user_id: string;
    full_name: string | null;
    first_name: string | null;
    username: string | null;
    place: number;
    chips: number;
    points: number;
  }>(
    `SELECT res.user_id, res.place, res.chips, res.points,
            u.full_name, u.first_name, u.username
     FROM results res
     JOIN users u ON u.id = res.user_id
     WHERE res.tournament_id = ?
     ORDER BY res.place ASC`,
    [tournamentId],
  );

  return rows.map((row) => ({
    userId: row.user_id,
    fullName: row.full_name ?? row.first_name ?? row.username ?? "Участник",
    username: row.username,
    place: row.place,
    chips: row.chips,
    points: row.points,
  }));
}

export function createTournament(input: {
  title: string;
  description: string;
  startsAt: string;
  venue: string;
  buyIn: number;
  maxPlayers: number;
  startingStack: number;
  levelDurationMin: number;
  createdBy: string;
}): TournamentSummary {
  const id = `t_${randomUUID()}`;
  const now = new Date().toISOString();

  run(
    `INSERT INTO tournaments (
       id, title, description, starts_at, venue, buy_in, max_players,
       starting_stack, level_duration_min, status, created_by, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'announced', ?, ?, ?)`,
    [
      id,
      input.title,
      input.description,
      input.startsAt,
      input.venue,
      input.buyIn,
      input.maxPlayers,
      input.startingStack,
      input.levelDurationMin,
      input.createdBy,
      now,
      now,
    ],
  );

  return findTournamentById(id)!;
}

export function deleteTournament(id: string) {
  run("DELETE FROM tournaments WHERE id = ?", [id]);
}

export function updateTournamentStatus(id: string, status: TournamentStatus) {
  run("UPDATE tournaments SET status = ?, updated_at = ? WHERE id = ?", [
    status,
    new Date().toISOString(),
    id,
  ]);
}

export function markTournamentNotified(id: string) {
  run("UPDATE tournaments SET notified_at = ?, updated_at = ? WHERE id = ?", [
    new Date().toISOString(),
    new Date().toISOString(),
    id,
  ]);
}

export function countTournamentsByStatus(status: TournamentStatus) {
  const row = one<{ count: number }>(
    "SELECT COUNT(*) AS count FROM tournaments WHERE status = ?",
    [status],
  );
  return Number(row?.count ?? 0);
}
