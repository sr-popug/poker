import { apiErrorResponse } from "@/shared/api/server";
import { getCurrentUser } from "@/features/auth-telegram/api/session";
import {
  cancelRegistration,
  registerForTournament,
} from "@/server/services/registration-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    const { id } = await params;
    const result = await registerForTournament(user, id);
    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    const { id } = await params;
    const result = await cancelRegistration(user, id);
    return Response.json(result);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
