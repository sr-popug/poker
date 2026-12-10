import "server-only";

import { findUserByTelegramId, setUserRole } from "@/entities/user/api/user-repository";
import type { User } from "@/entities/user/model/types";

const DEV_TELEGRAM_ID = 900000001;

export function getAdminTelegramIds(): number[] {
  return (process.env.ADMIN_TELEGRAM_IDS ?? "")
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isInteger(value) && value > 0);
}

export function isEnvAdmin(telegramId: number) {
  return getAdminTelegramIds().includes(telegramId);
}

/** Синхронизирует роль администратора из переменной окружения. */
export function applyEnvAdminRole(user: User): User {
  if (isEnvAdmin(user.telegramId) && user.role !== "admin") {
    setUserRole(user.id, "admin");
    return { ...user, role: "admin" };
  }
  return user;
}

export function isDevAuthAllowed() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.DEV_TELEGRAM_AUTH !== "false"
  );
}

/**
 * Локальный вход без Telegram: использует демо-администратора из сидов.
 * В production всегда выключен.
 */
export function getDevUser(): User | null {
  if (!isDevAuthAllowed()) return null;
  return findUserByTelegramId(DEV_TELEGRAM_ID);
}
