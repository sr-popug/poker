import {
  apiErrorResponse,
  parse,
  readJson,
} from "@/shared/api/server";
import { resultsSchema } from "@/entities/tournament/model/schema";
import { requireAdmin } from "@/features/auth-telegram/api/session";
import { publishTournamentResults } from "@/server/services/tournament-service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = parse(resultsSchema, await readJson(request));
    const details = await publishTournamentResults(id, body.results);
    return Response.json({ ok: true, results: details?.results ?? [] });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
