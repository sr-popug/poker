/**
 * Общие константы бренда и продукта.
 * Слой: shared — не зависит от других слоёв FSD.
 */
export const BRAND = {
  shortName: "ФСП Мурманск",
  name: "Мурманская федерация спортивного покера",
  city: "Мурманск",
  tagline: "Спортивный покер · Мурманск",
  supportUrl:
    process.env.NEXT_PUBLIC_SUPPORT_URL ?? "https://t.me/fsp_murmansk",
  botUsername: process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "",
  timeZone: "Europe/Moscow",
  timeZoneLabel: "МСК",
  minAge: 18,
} as const;

export const APP_LINKS = {
  home: "/",
  tournaments: "/tournaments",
  profile: "/profile",
  admin: "/admin",
} as const;

export const TOURNAMENT_STATUS_LABEL = {
  announced: "Регистрация открыта",
  registration_closed: "Регистрация закрыта",
  running: "Идёт игра",
  finished: "Завершён",
  cancelled: "Отменён",
} as const;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 500;

export const DEFAULT_STARTING_STACK = 75_000;
export const DEFAULT_VENUE = "г. Мурманск, ул. Инженерная, 22";

/** Фиксированный взнос за участие в турнире, ₽. */
export const ENTRY_FEE = 1500;

/** СБП-ссылка на оплату взноса по умолчанию (меняется в админ-панели). */
export const DEFAULT_PAYMENT_URL =
  process.env.NEXT_PUBLIC_PAYMENT_URL ||
  "https://qr.nspk.ru/AS20005HC550AVJF82T8JOTSUFIGCA01";
