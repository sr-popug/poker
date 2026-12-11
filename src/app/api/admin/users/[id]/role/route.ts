import { z } from "zod";

import {
  apiErrorResponse,
  HttpError,
  parse,
  readJson,
} from "@/shared/api/server";
import { findUserById, setUserRole } from "@/entities/user/api/user-repository";
import { isEnvAdmin } from "@/features/auth-telegram/api/admin-access";
import { requireAdmin } from "@/features/auth-telegram/api/session";

const roleSchema = z.object({
  role: z.enum(["admin", "member"], {
    message: "Некорректная роль",
  }),
});

/** Назначение и снятие прав администратора. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    if (id === admin.id) {
      throw new HttpError(409, "Нельзя изменить собственную роль");
    }

    const user = findUserById(id);
    if (!user) throw new HttpError(404, "Пользователь не найден");

    const body = parse(roleSchema, await readJson(request));

    if (body.role === "member" && isEnvAdmin(user.telegramId)) {
      throw new HttpError(
        409,
        "Этот администратор указан в ADMIN_TELEGRAM_IDS и всегда остаётся администратором",
      );
    }

    setUserRole(user.id, body.role);
    return Response.json({ user: findUserById(user.id) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
