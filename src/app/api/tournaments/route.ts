import { apiErrorResponse } from "@/shared/api/server";
import { listTournaments } from "@/entities/tournament/api/tournament-repository";
import type { TournamentScope } from "@/entities/tournament/api/tournament-repository";
import { getOptionalUser } from "@/features/auth-telegram/api/session";
import { connection } from "next/server";

const SCOPES: TournamentScope[] = ["upcoming", "past", "all"];

export async function GET(request: Request) {
  await connection();
  try {
    const viewer = await getOptionalUser();
    const url = new URL(request.url);
    const rawScope = url.searchParams.get("scope") ?? "upcoming";
    const scope = SCOPES.includes(rawScope as TournamentScope)
      ? (rawScope as TournamentScope)
      : "upcoming";
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit") ?? 50) || 50),
    );

    return Response.json({
      tournaments: listTournaments({
        viewerId: viewer?.id ?? null,
        scope,
        limit,
      }),
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
