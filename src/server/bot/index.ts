import "server-only";

import { Bot } from "grammy";

import { registerBotHandlers } from "./handlers";

let instance: Bot | null | undefined;

/** Ленивый singleton бота. Без токена возвращает null (dev-режим без бота). */
export function bot(): Bot | null {
  if (instance !== undefined) return instance;

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.warn(
      "[bot] TELEGRAM_BOT_TOKEN не задан. Уведомления и бот работают в выключенном режиме.",
    );
    instance = null;
    return instance;
  }

  const created = new Bot(token);
  registerBotHandlers(created);
  created.catch((error) => {
    console.error("[bot] unhandled error", error);
  });
  instance = created;
  return instance;
}

export function isBotConfigured() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}
