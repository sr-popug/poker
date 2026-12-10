import { apiErrorResponse, HttpError } from "@/shared/api/server";
import { findTournamentDetails } from "@/entities/tournament/api/tournament-repository";
import { getOptionalUser } from "@/features/auth-telegram/api/session";
import { connection } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection();
  try {
    const { id } = await params;
    const viewer = await getOptionalUser();
    const details = findTournamentDetails(id, viewer?.id ?? null);
    if (!details) throw new HttpError(404, "Турнир не найден");
    return Response.json(details);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
