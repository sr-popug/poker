import { apiErrorResponse, HttpError } from "@/shared/api/server";
import {
  findUserById,
  getUserRegistrations,
  getUserResults,
  getUserStats,
} from "@/entities/user/api/user-repository";
import type { AdminUserDetails } from "@/entities/user/model/types";
import { requireAdmin } from "@/features/auth-telegram/api/session";
import { connection } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection();
  try {
    await requireAdmin();
    const { id } = await params;
    const user = findUserById(id);
    if (!user) throw new HttpError(404, "Пользователь не найден");

    const payload: AdminUserDetails = {
      user,
      stats: getUserStats(user.id),
      results: getUserResults(user.id, 50),
      registrations: getUserRegistrations(user.id, 20),
    };

    return Response.json(payload);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
