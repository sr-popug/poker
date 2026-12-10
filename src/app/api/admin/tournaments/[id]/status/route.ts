import { z } from "zod";

import {
  apiErrorResponse,
  parse,
  readJson,
} from "@/shared/api/server";
import { requireAdmin } from "@/features/auth-telegram/api/session";
import { changeTournamentStatus } from "@/server/services/tournament-service";

const statusSchema = z.object({
  status: z.enum([
    "announced",
    "registration_closed",
    "running",
    "finished",
    "cancelled",
  ]),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = parse(statusSchema, await readJson(request));
    const tournament = changeTournamentStatus(id, body.status);
    return Response.json({ tournament });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
