import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export interface TelegramInitDataUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
  photo_url?: string;
}

export interface ValidatedInitData {
  user: TelegramInitDataUser;
  authDate: number;
  startParam?: string;
}

const MAX_INIT_DATA_AGE_SECONDS = 60 * 60 * 24;

/**
 * Проверка подписи Telegram WebApp initData по алгоритму из документации:
 * secret = HMAC_SHA256("WebAppData", bot_token)
 * hash   = HMAC_SHA256(secret, data_check_string)
 */
export function validateTelegramInitData(
  initData: string,
  botToken: string,
): ValidatedInitData {
  if (!initData) {
    throw new Error("Пустые данные авторизации Telegram");
  }

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) {
    throw new Error("В данных Telegram нет подписи");
  }

  params.delete("hash");
  // signature входит в data-check-string для hash (исключается только при
  // проверке Ed25519 у третьих лиц), поэтому его не удаляем.

  const dataCheckString = [...params.entries()]
    // Обычная лексикографическая сортировка: localeCompare зависит от локали сервера.
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();
  const expected = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected, "utf8");
  const actualBuffer = Buffer.from(hash, "utf8");

  if (
    expectedBuffer.length !== actualBuffer.length ||
    !timingSafeEqual(expectedBuffer, actualBuffer)
  ) {
    throw new Error("Неверная подпись Telegram");
  }

  const authDate = Number(params.get("auth_date") ?? 0);
  if (!authDate) {
    throw new Error("В данных Telegram нет времени авторизации");
  }
  if (Date.now() / 1000 - authDate > MAX_INIT_DATA_AGE_SECONDS) {
    throw new Error("Сессия Telegram устарела, откройте приложение заново");
  }

  const rawUser = params.get("user");
  if (!rawUser) {
    throw new Error("Telegram не передал данные пользователя");
  }

  let user: TelegramInitDataUser;
  try {
    user = JSON.parse(rawUser) as TelegramInitDataUser;
  } catch {
    throw new Error("Не удалось прочитать данные пользователя Telegram");
  }

  if (!user?.id) {
    throw new Error("Некорректные данные пользователя Telegram");
  }

  return {
    user,
    authDate,
    startParam: params.get("start_param") ?? undefined,
  };
}
