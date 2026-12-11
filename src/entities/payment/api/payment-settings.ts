import "server-only";

import { one, run } from "@/shared/lib/db/client";
import { DEFAULT_PAYMENT_URL } from "@/shared/config/app";

const PAYMENT_URL_KEY = "payment_url";

/** Настройки федерации, редактируемые в админ-панели. */
export function getPaymentUrl(): string {
  const row = one<{ value: string }>("SELECT value FROM settings WHERE key = ?", [
    PAYMENT_URL_KEY,
  ]);
  const value = row?.value?.trim();
  return value || DEFAULT_PAYMENT_URL;
}

export function setPaymentUrl(url: string) {
  run(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [PAYMENT_URL_KEY, url.trim(), new Date().toISOString()],
  );
  return getPaymentUrl();
}
