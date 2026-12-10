import { apiErrorResponse } from "@/shared/api/server";
import { listUsers } from "@/entities/user/api/user-repository";
import { requireAdmin } from "@/features/auth-telegram/api/session";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  try {
    await requireAdmin();
    const url = new URL(request.url);
    const query = url.searchParams.get("query") ?? "";
    return Response.json({ users: listUsers(query) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
