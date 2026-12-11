import { apiErrorResponse, HttpError, readJson } from "@/shared/api/server";
import { validateTelegramInitData } from "@/shared/lib/telegram/init-data";
import { upsertTelegramUser } from "@/entities/user/api/user-repository";
import {
  applyEnvAdminRole,
  getDevUser,
  isDevAuthAllowed,
} from "@/features/auth-telegram/api/admin-access";
import {
  buildMeResponse,
  setSessionCookie,
} from "@/features/auth-telegram/api/session";
import type { MeResponse } from "@/entities/user/model/types";

export async function POST(request: Request) {
  try {
    const body = (await readJson(request)) as { initData?: unknown };
    const initData = typeof body.initData === "string" ? body.initData.trim() : "";
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();

    let user = null;

    if (initData) {
      if (!botToken) {
        throw new HttpError(
          500,
          "Бот не настроен: отсутствует TELEGRAM_BOT_TOKEN",
          "bot_not_configured",
        );
      }

      try {
        const validated = validateTelegramInitData(initData, botToken);
        user = upsertTelegramUser(validated.user);
      } catch (error) {
        // Диагностика без раскрытия токена: какой бот настроен на сервере.
        const details: string[] = [];
        const rawToken = process.env.TELEGRAM_BOT_TOKEN ?? "";
        if (rawToken !== rawToken.trim()) details.push("в токене лишние пробелы");
        details.push(`id бота сервера: ${botToken.split(":")[0]}`);
        try {
          const me = (await fetch(
            `https://api.telegram.org/bot${botToken}/getMe`,
            { cache: "no-store" },
          ).then((response) => response.json())) as {
            ok?: boolean;
            result?: { username?: string };
          };
          if (me.ok && me.result?.username) {
            details.push(`бот сервера: @${me.result.username}`);
          } else {
            details.push("токен сервера невалиден");
          }
        } catch {
          // Сеть недоступна — оставляем только базовую ошибку.
        }
        const receivedKeys = [...new URLSearchParams(initData).keys()];
        details.push(`поля initData: ${receivedKeys.join(", ")}`);

        throw new HttpError(
          401,
          `${
            error instanceof Error
              ? error.message
              : "Не удалось проверить данные Telegram"
          }${details.length > 0 ? ` (${details.join(", ")})` : ""}`,
          "invalid_init_data",
        );
      }
    } else if (isDevAuthAllowed()) {
      user = getDevUser();
    }

    if (!user) {
      throw new HttpError(
        401,
        "Откройте приложение через Telegram. Локальный вход доступен только в dev-режиме с демо-данными.",
        "unauthorized",
      );
    }

    user = applyEnvAdminRole(user);

    if (user.status === "blocked") {
      throw new HttpError(
        403,
        "Доступ к приложению ограничен администратором",
        "blocked",
      );
    }

    await setSessionCookie(user.id);

    return Response.json(buildMeResponse(user) satisfies MeResponse);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
