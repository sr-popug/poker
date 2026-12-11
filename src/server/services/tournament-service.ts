import "server-only";

import { HttpError } from "@/shared/api/server";
import { transaction } from "@/shared/lib/db/client";
import { calculateTournamentPoints } from "@/shared/lib/rating";
import {
  createTournament as createTournamentRecord,
  deleteTournament as deleteTournamentRecord,
  findTournamentById,
  findTournamentDetails,
  listParticipants,
  markTournamentNotified,
  updateTournamentStatus,
} from "@/entities/tournament/api/tournament-repository";
import type {
  TournamentStatus,
  TournamentSummary,
} from "@/entities/tournament/model/types";
import type { CreateTournamentInput } from "@/entities/tournament/model/schema";
import { resultsSchema } from "@/entities/tournament/model/schema";
import { findUserById } from "@/entities/user/api/user-repository";
import type { User } from "@/entities/user/model/types";
import { ENTRY_FEE } from "@/shared/config/app";
import {
  notifyResultsPublished,
  notifyTournamentPublished,
} from "@/server/bot/notifications";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { run } from "@/shared/lib/db/client";

const STATUS_TRANSITIONS: Record<TournamentStatus, TournamentStatus[]> = {
  announced: ["registration_closed", "running", "cancelled"],
  registration_closed: ["announced", "running", "cancelled"],
  running: ["finished", "cancelled"],
  finished: [],
  cancelled: [],
};

export async function createTournamentByAdmin(
  admin: User,
  input: CreateTournamentInput,
): Promise<{
  tournament: TournamentSummary;
  notification: { sent: number; failed: number; skipped: boolean };
}> {
  const created = createTournamentRecord({
    title: input.title,
    description: input.description,
    startsAt: input.startsAt,
    venue: input.venue,
    buyIn: ENTRY_FEE,
    maxPlayers: input.maxPlayers,
    startingStack: input.startingStack,
    levelDurationMin: input.levelDurationMin,
    createdBy: admin.id,
  });

  let notification = { sent: 0, failed: 0, skipped: true };
  if (input.notify) {
    notification = await notifyTournamentPublished(created);
    markTournamentNotified(created.id);
  }

  return {
    tournament: findTournamentById(created.id)!,
    notification,
  };
}

export async function resendTournamentAnnouncement(tournamentId: string) {
  const tournament = findTournamentById(tournamentId);
  if (!tournament) throw new HttpError(404, "Турнир не найден");
  if (tournament.status === "finished" || tournament.status === "cancelled") {
    throw new HttpError(409, "Нельзя анонсировать завершённый или отменённый турнир");
  }

  const notification = await notifyTournamentPublished(tournament);
  markTournamentNotified(tournament.id);
  return notification;
}

export function deleteTournamentByAdmin(tournamentId: string) {
  const tournament = findTournamentById(tournamentId);
  if (!tournament) throw new HttpError(404, "Турнир не найден");

  // Регистрации, платежи и результаты удаляются каскадом (PRAGMA foreign_keys = ON).
  deleteTournamentRecord(tournamentId);
}

export function changeTournamentStatus(
  tournamentId: string,
  status: TournamentStatus,
) {
  const tournament = findTournamentById(tournamentId);
  if (!tournament) throw new HttpError(404, "Турнир не найден");

  if (!STATUS_TRANSITIONS[tournament.status].includes(status)) {
    throw new HttpError(
      409,
      `Нельзя перевести турнир из статуса «${tournament.status}» в «${status}»`,
    );
  }

  updateTournamentStatus(tournamentId, status);
  return findTournamentById(tournamentId)!;
}

export async function publishTournamentResults(
  tournamentId: string,
  rawResults: z.infer<typeof resultsSchema>["results"],
) {
  const tournament = findTournamentById(tournamentId);
  if (!tournament) throw new HttpError(404, "Турнир не найден");
  if (tournament.status === "cancelled") {
    throw new HttpError(409, "Нельзя вносить результаты в отменённый турнир");
  }

  const participants = listParticipants(tournamentId).filter(
    (participant) => participant.registrationStatus === "confirmed",
  );
  const participantIds = new Set(participants.map((item) => item.userId));

  for (const row of rawResults) {
    if (!participantIds.has(row.userId)) {
      throw new HttpError(422, "В результатах есть участник без подтверждённой регистрации");
    }
  }

  const players = Math.max(participants.length, rawResults.length);
  // Победитель — у кого больше фишек на финише; место считается автоматически.
  const ranked = [...rawResults]
    .sort((left, right) => right.chips - left.chips)
    .map((row, index) => ({ ...row, place: index + 1 }));
  const now = new Date().toISOString();

  transaction(() => {
    run("DELETE FROM results WHERE tournament_id = ?", [tournamentId]);
    for (const row of ranked) {
      run(
        `INSERT INTO results (id, tournament_id, user_id, place, chips, points, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          `res_${randomUUID()}`,
          tournamentId,
          row.userId,
          row.place,
          row.chips,
          calculateTournamentPoints(row.place, players),
          now,
        ],
      );
    }
    run("UPDATE tournaments SET status = 'finished', updated_at = ? WHERE id = ?", [
      now,
      tournamentId,
    ]);
  });

  for (const row of ranked) {
    const user = findUserById(row.userId);
    if (user) {
      await notifyResultsPublished(user, tournamentId, {
        place: row.place,
        chips: row.chips,
        points: calculateTournamentPoints(row.place, players),
      });
    }
  }

  return findTournamentDetails(tournamentId, null);
}
