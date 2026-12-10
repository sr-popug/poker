import { apiErrorResponse } from "@/shared/api/server";
import { requireAdmin } from "@/features/auth-telegram/api/session";
import { resendTournamentAnnouncement } from "@/server/services/tournament-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const notification = await resendTournamentAnnouncement(id);
    return Response.json({ notification });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
