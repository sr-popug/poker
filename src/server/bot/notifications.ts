import "server-only";

import { findTournamentById } from "@/entities/tournament/api/tournament-repository";
import type { Tournament, TournamentSummary } from "@/entities/tournament/model/types";
import type { User } from "@/entities/user/model/types";
import { listActiveUsersForBroadcast } from "@/entities/user/api/user-repository";
import { formatDateTime, formatTime } from "@/shared/lib/format/date";
import { formatMoney } from "@/shared/lib/format/money";
import { escapeHtml } from "@/shared/lib/format/html";
import { getAppUrl } from "@/server/payments/provider";

function tournamentUrl(tournamentId: string) {
  return `${getAppUrl()}/tournaments/${tournamentId}`;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function send(userId: number, text: string, url?: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return false;

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: userId,
          text,
          parse_mode: "HTML",
          link_preview_options: { is_disabled: true },
          ...(url
            ? {
                reply_markup: {
                  inline_keyboard: [
                    [{ text: "Открыть турнир", web_app: { url } }],
                  ],
                },
              }
            : {}),
        }),
        cache: "no-store",
      },
    );
    return response.ok;
  } catch (error) {
    console.warn("[bot] sendMessage failed", userId, error);
    return false;
  }
}

export async function notifyTournamentPublished(
  tournament: Tournament | TournamentSummary,
): Promise<{ sent: number; failed: number; skipped: boolean }> {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.warn("[bot] TELEGRAM_BOT_TOKEN не задан — анонс не отправлен");
    return { sent: 0, failed: 0, skipped: true };
  }

  const users = listActiveUsersForBroadcast();
  const seatsLeft = "seatsLeft" in tournament ? tournament.seatsLeft : tournament.maxPlayers;

  const text = [
    "♠️ <b>Новый турнир федерации</b>",
    "",
    `<b>${escapeHtml(tournament.title)}</b>`,
    `📅 ${formatDateTime(tournament.startsAt)} ${"МСК"}`,
    `📍 ${escapeHtml(tournament.venue)}`,
    `💵 Взнос: <b>${formatMoney(tournament.buyIn)}</b>`,
    `👥 Мест: ${tournament.maxPlayers}${typeof seatsLeft === "number" ? ` · свободно ${seatsLeft}` : ""}`,
    "",
    escapeHtml(tournament.description.slice(0, 320)),
    "",
    "<i>Регистрация и оплата взноса — в мини-приложении.</i>",
  ].join("\n");

  let sent = 0;
  let failed = 0;

  for (const user of users) {
    const ok = await send(user.telegramId, text, tournamentUrl(tournament.id));
    if (ok) sent += 1;
    else failed += 1;
    await sleep(45);
  }

  return { sent, failed, skipped: false };
}

export async function notifyRegistrationConfirmed(
  user: User,
  tournament: Pick<Tournament, "id" | "title" | "startsAt" | "venue" | "buyIn">,
) {
  const text = [
    "✅ <b>Вы зарегистрированы</b>",
    "",
    `<b>${escapeHtml(tournament.title)}</b>`,
    `📅 ${formatDateTime(tournament.startsAt)} МСК`,
    `📍 ${escapeHtml(tournament.venue)}`,
    `💵 Взнос оплачен: ${formatMoney(tournament.buyIn)}`,
    "",
    "Приходите за 20–30 минут до начала, возьмите документ для подтверждения личности.",
  ].join("\n");

  await send(user.telegramId, text, tournamentUrl(tournament.id));
}

export async function notifyRegistrationCancelled(
  user: User,
  tournament: Pick<Tournament, "id" | "title">,
) {
  await send(
    user.telegramId,
    [
      "Регистрация отменена",
      "",
      `<b>${escapeHtml(tournament.title)}</b>`,
      "",
      "Если вы уже оплатили взнос, вопрос возврата решает администратор федерации.",
    ].join("\n"),
    tournamentUrl(tournament.id),
  );
}

export async function notifyWaitlistPromoted(
  user: User,
  tournament: Pick<Tournament, "id" | "title" | "startsAt" | "buyIn">,
) {
  const text = [
    "🎟 <b>Освободилось место</b>",
    "",
    `<b>${escapeHtml(tournament.title)}</b>`,
    `📅 ${formatDateTime(tournament.startsAt)} МСК`,
    "",
    tournament.buyIn > 0
      ? `Чтобы закрепить место, оплатите взнос <b>${formatMoney(tournament.buyIn)}</b> в мини-приложении.`
      : "Ваше место подтверждено. Ждём вас на турнире!",
  ].join("\n");

  await send(user.telegramId, text, tournamentUrl(tournament.id));
}

export async function notifyResultsPublished(
  user: User,
  tournamentId: string,
  result: { place: number; chips: number; points: number },
) {
  const tournament = findTournamentById(tournamentId);
  if (!tournament) return;

  const text = [
    "🏁 <b>Турнир завершён</b>",
    "",
    `<b>${escapeHtml(tournament.title)}</b>`,
    `Ваше место: <b>${result.place}</b>`,
    `Фишек на финише: <b>${new Intl.NumberFormat("ru-RU").format(result.chips)}</b>`,
    `Очки рейтинга: <b>+${result.points}</b>`,
  ].join("\n");

  await send(user.telegramId, text, tournamentUrl(tournamentId));
}

export async function notifyTournamentReminder(
  user: User,
  tournamentId: string,
) {
  const tournament = findTournamentById(tournamentId);
  if (!tournament) return;

  await send(
    user.telegramId,
    [
      "⏰ <b>Напоминание о турнире</b>",
      "",
      `<b>${escapeHtml(tournament.title)}</b>`,
      `Сегодня в ${formatTime(tournament.startsAt)} МСК`,
      `📍 ${escapeHtml(tournament.venue)}`,
    ].join("\n"),
    tournamentUrl(tournamentId),
  );
}
