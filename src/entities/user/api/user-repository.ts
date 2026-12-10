import "server-only";

import { randomUUID } from "node:crypto";

import { calculateTournamentPoints } from "@/shared/lib/rating";
import { all, one, run } from "@/shared/lib/db/client";

import type {
  AdminUserListItem,
  LeaderboardEntry,
  OnboardingStep,
  User,
  UserResult,
  UserRole,
  UserStats,
  UserStatus,
  UserUpcomingRegistration,
} from "../model/types";

interface UserRow {
  id: string;
  telegram_id: number;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  photo_url: string | null;
  full_name: string | null;
  birth_date: string | null;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  onboarding_step: OnboardingStep;
  consent_at: string | null;
  blocked_at: string | null;
  block_reason: string | null;
  created_at: string;
}

export interface TelegramProfile {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  photo_url?: string;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    telegramId: row.telegram_id,
    username: row.username,
    firstName: row.first_name,
    lastName: row.last_name,
    photoUrl: row.photo_url,
    fullName: row.full_name,
    birthDate: row.birth_date,
    phone: row.phone,
    role: row.role,
    status: row.status,
    onboardingStep: row.onboarding_step,
    consentAt: row.consent_at,
    blockedAt: row.blocked_at,
    blockReason: row.block_reason,
    createdAt: row.created_at,
  };
}

export function findUserById(id: string): User | null {
  const row = one<UserRow>("SELECT * FROM users WHERE id = ?", [id]);
  return row ? mapUser(row) : null;
}

export function findUserByTelegramId(telegramId: number): User | null {
  const row = one<UserRow>("SELECT * FROM users WHERE telegram_id = ?", [
    telegramId,
  ]);
  return row ? mapUser(row) : null;
}

export function upsertTelegramUser(profile: TelegramProfile): User {
  const existing = findUserByTelegramId(profile.id);
  const now = new Date().toISOString();

  if (existing) {
    run(
      `UPDATE users
       SET username = ?, first_name = ?, last_name = ?, photo_url = ?, updated_at = ?
       WHERE id = ?`,
      [
        profile.username ?? existing.username,
        profile.first_name ?? existing.firstName,
        profile.last_name ?? existing.lastName,
        profile.photo_url ?? existing.photoUrl,
        now,
        existing.id,
      ],
    );
    return findUserById(existing.id)!;
  }

  const id = `usr_${randomUUID()}`;
  run(
    `INSERT INTO users (
       id, telegram_id, username, first_name, last_name, photo_url,
       role, status, onboarding_step, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, 'member', 'new', 'name', ?, ?)`,
    [
      id,
      profile.id,
      profile.username ?? null,
      profile.first_name ?? null,
      profile.last_name ?? null,
      profile.photo_url ?? null,
      now,
      now,
    ],
  );
  return findUserById(id)!;
}

export function completeOnboarding(
  userId: string,
  input: {
    fullName: string;
    birthDate: string;
    phone?: string | null;
    consent: boolean;
  },
): User {
  const now = new Date().toISOString();
  run(
    `UPDATE users
     SET full_name = ?, birth_date = ?, phone = COALESCE(?, phone), onboarding_step = 'done',
         consent_at = ?, status = CASE WHEN status = 'blocked' THEN status ELSE 'active' END,
         updated_at = ?
     WHERE id = ?`,
    [
      input.fullName,
      input.birthDate,
      input.phone ?? null,
      input.consent ? now : null,
      now,
      userId,
    ],
  );
  return findUserById(userId)!;
}

export function setOnboardingStep(userId: string, step: OnboardingStep) {
  run("UPDATE users SET onboarding_step = ?, updated_at = ? WHERE id = ?", [
    step,
    new Date().toISOString(),
    userId,
  ]);
}

export function setUserName(userId: string, fullName: string) {
  run("UPDATE users SET full_name = ?, updated_at = ? WHERE id = ?", [
    fullName,
    new Date().toISOString(),
    userId,
  ]);
}

export function setUserBirthDate(userId: string, birthDate: string) {
  run("UPDATE users SET birth_date = ?, updated_at = ? WHERE id = ?", [
    birthDate,
    new Date().toISOString(),
    userId,
  ]);
}

export function setUserPhone(userId: string, phone: string) {
  run("UPDATE users SET phone = ?, updated_at = ? WHERE id = ?", [
    phone,
    new Date().toISOString(),
    userId,
  ]);
}

export function setUserConsent(userId: string) {
  const now = new Date().toISOString();
  run(
    `UPDATE users
     SET consent_at = ?, onboarding_step = 'done',
         status = CASE WHEN status = 'blocked' THEN status ELSE 'active' END,
         updated_at = ?
     WHERE id = ?`,
    [now, now, userId],
  );
}

export function setUserRole(userId: string, role: UserRole) {
  if (role === "admin") {
    run("UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?", [
      new Date().toISOString(),
      userId,
    ]);
  }
}

export function setUserBlocked(
  userId: string,
  blocked: boolean,
  reason: string | null,
) {
  const now = new Date().toISOString();
  run(
    `UPDATE users
     SET status = ?, blocked_at = ?, block_reason = ?, updated_at = ?
     WHERE id = ?`,
    [
      blocked ? "blocked" : "active",
      blocked ? now : null,
      blocked ? reason : null,
      now,
      userId,
    ],
  );
}

export function listUsers(query = ""): AdminUserListItem[] {
  const search = query.trim().toLowerCase();
  const rows = all<UserRow & { played: number; points: number; best_stack: number }>(
    `SELECT u.*,
       (SELECT COUNT(*) FROM results res WHERE res.user_id = u.id) AS played,
       (SELECT COALESCE(SUM(res.points), 0) FROM results res WHERE res.user_id = u.id) AS points,
       (SELECT COALESCE(MAX(res.chips), 0) FROM results res WHERE res.user_id = u.id) AS best_stack
     FROM users u
     WHERE ? = '' OR lower(
       COALESCE(u.full_name, '') || ' ' ||
       COALESCE(u.username, '') || ' ' ||
       COALESCE(u.first_name, '') || ' ' ||
       COALESCE(u.last_name, '')
     ) LIKE '%' || ? || '%'
     ORDER BY CASE u.status WHEN 'blocked' THEN 1 ELSE 0 END, u.created_at DESC`,
    [search, search],
  );

  return rows.map((row) => ({
    ...mapUser(row),
    played: Number(row.played),
    points: Number(row.points),
    bestStack: Number(row.best_stack),
  }));
}

export function listActiveUsersForBroadcast(): User[] {
  const rows = all<UserRow>(
    `SELECT * FROM users
     WHERE status = 'active' AND consent_at IS NOT NULL
     ORDER BY created_at ASC`,
  );
  return rows.map(mapUser);
}

interface ResultStatRow {
  place: number;
  chips: number;
  points: number;
  players: number;
}

export function getUserResults(userId: string, limit = 20): UserResult[] {
  const rows = all<{
    id: string;
    tournament_id: string;
    title: string;
    starts_at: string;
    buy_in: number;
    place: number;
    chips: number;
    points: number;
    players: number;
  }>(
    `SELECT res.id, res.tournament_id, res.place, res.chips, res.points,
            t.title, t.starts_at, t.buy_in,
            (SELECT COUNT(*) FROM results r2 WHERE r2.tournament_id = t.id) AS players
     FROM results res
     JOIN tournaments t ON t.id = res.tournament_id
     WHERE res.user_id = ?
     ORDER BY t.starts_at DESC
     LIMIT ?`,
    [userId, limit],
  );

  return rows.map((row) => ({
    id: row.id,
    tournamentId: row.tournament_id,
    tournamentTitle: row.title,
    startsAt: row.starts_at,
    buyIn: row.buy_in,
    place: row.place,
    chips: row.chips,
    points: row.points,
    players: Number(row.players),
  }));
}

export function getUserRegistrations(
  userId: string,
  limit = 10,
): UserUpcomingRegistration[] {
  const rows = all<{
    registration_id: string;
    registration_status: "confirmed" | "pending_payment" | "waitlist";
    tournament_id: string;
    title: string;
    starts_at: string;
    venue: string;
    buy_in: number;
  }>(
    `SELECT reg.id AS registration_id, reg.status AS registration_status,
            t.id AS tournament_id, t.title, t.starts_at, t.venue, t.buy_in
     FROM registrations reg
     JOIN tournaments t ON t.id = reg.tournament_id
     WHERE reg.user_id = ?
       AND reg.status IN ('confirmed', 'pending_payment', 'waitlist')
       AND t.status IN ('announced', 'registration_closed', 'running')
       AND t.starts_at > ?
     ORDER BY t.starts_at ASC
     LIMIT ?`,
    [userId, new Date(Date.now() - 6 * 3_600_000).toISOString(), limit],
  );

  return rows.map((row) => ({
    registrationId: row.registration_id,
    registrationStatus: row.registration_status,
    tournamentId: row.tournament_id,
    title: row.title,
    startsAt: row.starts_at,
    venue: row.venue,
    buyIn: row.buy_in,
  }));
}

export function getUserStats(userId: string): UserStats {
  const rows = all<ResultStatRow>(
    `SELECT res.place, res.chips, res.points,
            (SELECT COUNT(*) FROM results r2 WHERE r2.tournament_id = res.tournament_id) AS players
     FROM results res
     WHERE res.user_id = ?`,
    [userId],
  );

  const played = rows.length;
  const wins = rows.filter((row) => row.place === 1).length;
  const points = rows.reduce((sum, row) => sum + row.points, 0);
  const bestStack = rows.reduce((best, row) => Math.max(best, row.chips), 0);
  const bestPlace = played ? Math.min(...rows.map((row) => row.place)) : null;

  const totals = one<{ points: number; best_stack: number }>(
    `SELECT COALESCE(SUM(points), 0) AS points,
            COALESCE(MAX(chips), 0) AS best_stack
     FROM results WHERE user_id = ?`,
    [userId],
  );

  const ranked = one<{ count: number }>(
    `SELECT COUNT(*) AS count FROM (
       SELECT user_id FROM results GROUP BY user_id
     )`,
  );

  let rank: number | null = null;
  if (played && totals) {
    const ahead = one<{ count: number }>(
      `SELECT COUNT(*) AS count FROM (
         SELECT user_id, SUM(points) AS points, MAX(chips) AS best_stack
         FROM results GROUP BY user_id
       ) WHERE points > ? OR (points = ? AND best_stack > ?)`,
      [totals.points, totals.points, totals.best_stack],
    );
    rank = Number(ahead?.count ?? 0) + 1;
  }

  return {
    played,
    wins,
    points,
    bestPlace,
    bestStack,
    rank,
    totalRankedPlayers: Number(ranked?.count ?? 0),
  };
}

export function getLeaderboard(limit = 5): LeaderboardEntry[] {
  const rows = all<{
    user_id: string;
    full_name: string | null;
    first_name: string | null;
    username: string | null;
    photo_url: string | null;
    points: number;
    best_stack: number;
    played: number;
    rank: number;
  }>(
    `WITH totals AS (
       SELECT user_id, SUM(points) AS points, MAX(chips) AS best_stack, COUNT(*) AS played
       FROM results GROUP BY user_id
     )
     SELECT u.id AS user_id, u.full_name, u.first_name, u.username, u.photo_url,
            t.points, t.best_stack, t.played,
            RANK() OVER (ORDER BY t.points DESC, t.best_stack DESC) AS rank
     FROM totals t
     JOIN users u ON u.id = t.user_id
     WHERE u.status != 'blocked'
     ORDER BY rank ASC
     LIMIT ?`,
    [limit],
  );

  return rows.map((row) => ({
    userId: row.user_id,
    fullName: row.full_name ?? row.first_name ?? row.username ?? "Участник",
    username: row.username,
    photoUrl: row.photo_url,
    points: Number(row.points),
    bestStack: Number(row.best_stack),
    played: Number(row.played),
    rank: Number(row.rank),
  }));
}

export function calculatePointsForUser(place: number, players: number) {
  return calculateTournamentPoints(place, players);
}
