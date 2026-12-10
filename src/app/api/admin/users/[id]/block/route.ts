import {
  apiErrorResponse,
  HttpError,
  parse,
  readJson,
} from "@/shared/api/server";
import { blockUserSchema } from "@/entities/tournament/model/schema";
import {
  findUserById,
  setUserBlocked,
} from "@/entities/user/api/user-repository";
import { requireAdmin } from "@/features/auth-telegram/api/session";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    if (id === admin.id) {
      throw new HttpError(409, "Нельзя заблокировать самого себя");
    }

    const user = findUserById(id);
    if (!user) throw new HttpError(404, "Пользователь не найден");

    const body = parse(blockUserSchema, await readJson(request));
    setUserBlocked(user.id, body.blocked, body.reason);

    return Response.json({ user: findUserById(user.id) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
