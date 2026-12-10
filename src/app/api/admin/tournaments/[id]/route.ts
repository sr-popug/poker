import { apiErrorResponse, HttpError } from "@/shared/api/server";
import {
  findTournamentById,
  listParticipants,
  listResults,
} from "@/entities/tournament/api/tournament-repository";
import type { AdminTournamentDetails } from "@/entities/tournament/model/types";
import { requireAdmin } from "@/features/auth-telegram/api/session";
import { deleteTournamentByAdmin } from "@/server/services/tournament-service";
import { connection } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection();
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const tournament = findTournamentById(id, admin.id);
    if (!tournament) throw new HttpError(404, "Турнир не найден");

    const payload: AdminTournamentDetails = {
      tournament,
      participants: listParticipants(id),
      results: listResults(id),
    };

    return Response.json(payload);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection();
  try {
    await requireAdmin();
    const { id } = await params;
    deleteTournamentByAdmin(id);
    return Response.json({ ok: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
