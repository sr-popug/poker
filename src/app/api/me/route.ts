import { apiErrorResponse } from "@/shared/api/server";
import {
  buildMeResponse,
  getCurrentUser,
} from "@/features/auth-telegram/api/session";
import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    const user = await getCurrentUser();
    return Response.json(buildMeResponse(user));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
