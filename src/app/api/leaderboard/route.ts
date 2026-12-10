import { apiErrorResponse } from "@/shared/api/server";
import { getLeaderboard } from "@/entities/user/api/user-repository";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  try {
    const url = new URL(request.url);
    const limit = Math.min(
      50,
      Math.max(1, Number(url.searchParams.get("limit") ?? 5) || 5),
    );
    return Response.json({ entries: getLeaderboard(limit) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
