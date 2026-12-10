import { BRAND } from "@/shared/config/app";

const TIME_ZONE = BRAND.timeZone;

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  timeZone: TIME_ZONE,
});

const dateWithWeekdayFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  weekday: "short",
  timeZone: TIME_ZONE,
});

const shortDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
  timeZone: TIME_ZONE,
});

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

const fullDateTimeFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

const weekdayFormatter = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long",
  timeZone: TIME_ZONE,
});

const monthShortFormatter = new Intl.DateTimeFormat("ru-RU", {
  month: "short",
  timeZone: TIME_ZONE,
});

/** «12 декабря» */
export function formatDate(iso: string) {
  return dateFormatter.format(new Date(iso));
}

/** «12 декабря, пт» */
export function formatDateWithWeekday(iso: string) {
  return dateWithWeekdayFormatter.format(new Date(iso)).replace(" г.", "");
}

/** «12.12.26» */
export function formatDateShort(iso: string) {
  return shortDateFormatter.format(new Date(iso));
}

/** «19:00» */
export function formatTime(iso: string) {
  return timeFormatter.format(new Date(iso));
}

/** «12 декабря, 19:00» */
export function formatDateTime(iso: string) {
  return fullDateTimeFormatter.format(new Date(iso)).replace(" г.", "");
}

export function formatWeekday(iso: string) {
  return weekdayFormatter.format(new Date(iso));
}

export function formatMonthShort(iso: string) {
  return monthShortFormatter
    .format(new Date(iso))
    .replace(".", "")
    .toUpperCase();
}

export function formatDayNumber(iso: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}

/** ISO → значение для `<input type="datetime-local">` в МСК. */
export function toMskInputValue(iso: string) {
  const parts = new Intl.DateTimeFormat("ru-RU", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TIME_ZONE,
  }).formatToParts(new Date(iso));

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";

  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** Значение `datetime-local` трактуем как время МСК и переводим в ISO (UTC). */
export function mskInputToIso(value: string) {
  const parsed = new Date(`${value}:00+03:00`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Некорректная дата и время");
  }
  return parsed.toISOString();
}

export function minutesUntil(iso: string) {
  return Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  totalMinutes: number;
  isPast: boolean;
}

export function getCountdown(iso: string): Countdown {
  const diffMs = new Date(iso).getTime() - Date.now();
  const totalMinutes = Math.floor(diffMs / 60_000);
  const abs = Math.max(0, totalMinutes);
  return {
    days: Math.floor(abs / (60 * 24)),
    hours: Math.floor((abs % (60 * 24)) / 60),
    minutes: abs % 60,
    totalMinutes,
    isPast: diffMs <= 0,
  };
}

/** «через 2 дня», «сегодня», «14 декабря» */
export function formatRelativeDay(iso: string) {
  const target = new Date(iso);
  const now = new Date();
  const dayMs = 86_400_000;
  const targetDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate()),
  );
  const nowDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const diff = Math.round((targetDay.getTime() - nowDay.getTime()) / dayMs);

  if (diff === 0) return "Сегодня";
  if (diff === 1) return "Завтра";
  if (diff === 2) return "Послезавтра";
  if (diff > 2 && diff < 7) return `Через ${diff} ${pluralRu(diff, ["день", "дня", "дней"])}`;
  return formatDate(iso);
}

export function pluralRu(
  value: number,
  forms: [one: string, few: string, many: string],
) {
  const abs = Math.abs(value) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

export function formatPlayers(value: number) {
  return `${value} ${pluralRu(value, ["игрок", "игрока", "игроков"])}`;
}

export function formatPlaces(value: number) {
  return `${value} ${pluralRu(value, ["место", "места", "мест"])}`;
}

/** Разбор даты рождения из бота: 12.03.1994, 12/03/1994 или 1994-03-12. */
export function parseBirthDateInput(input: string): string | null {
  const value = input.trim();
  let year: number;
  let month: number;
  let day: number;

  const dotted = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dotted) {
    day = Number(dotted[1]);
    month = Number(dotted[2]);
    year = Number(dotted[3]);
  } else if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function calculateAge(birthDate: string, now = new Date()) {
  const birth = new Date(`${birthDate}T00:00:00Z`);
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - birth.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birth.getUTCDate())) {
    age -= 1;
  }
  return age;
}

export function formatBirthDate(birthDate: string) {
  const [year, month, day] = birthDate.split("-");
  return `${day}.${month}.${year}`;
}

export function formatDurationMinutes(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours && minutes) return `${hours} ч ${minutes} мин`;
  if (hours) return `${hours} ч`;
  return `${minutes} мин`;
}
