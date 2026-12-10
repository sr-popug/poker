import {
  apiErrorResponse,
  parse,
  readJson,
} from "@/shared/api/server";
import { createTournamentSchema } from "@/entities/tournament/model/schema";
import { listTournaments } from "@/entities/tournament/api/tournament-repository";
import { requireAdmin } from "@/features/auth-telegram/api/session";
import { createTournamentByAdmin } from "@/server/services/tournament-service";
import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    await requireAdmin();
    return Response.json({
      tournaments: listTournaments({ scope: "all", limit: 100 }),
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const input = parse(createTournamentSchema, await readJson(request));
    const result = await createTournamentByAdmin(admin, input);
    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
