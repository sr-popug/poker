import "server-only";

import { InlineKeyboard, type Bot, type Context } from "grammy";

import {
  findTournamentById,
  listTournaments,
} from "@/entities/tournament/api/tournament-repository";
import {
  findUserByTelegramId,
  setOnboardingStep,
  setUserBirthDate,
  setUserConsent,
  setUserName,
  setUserPhone,
  upsertTelegramUser,
} from "@/entities/user/api/user-repository";
import { birthDateSchema, fullNameSchema } from "@/entities/user/model/schema";
import type { User } from "@/entities/user/model/types";
import { isOnboarded } from "@/entities/user/model/types";
import { applyEnvAdminRole } from "@/features/auth-telegram/api/admin-access";
import { getAppUrl } from "@/server/payments/provider";
import { BRAND } from "@/shared/config/app";
import {
  formatDateTime,
  formatTime,
  parseBirthDateInput,
} from "@/shared/lib/format/date";
import { escapeHtml } from "@/shared/lib/format/html";
import { formatMoney } from "@/shared/lib/format/money";

const appUrl = () => getAppUrl();

/** Номера из Telegram приходят без «+», приводим к читаемому виду. */
function normalizePhone(raw: string) {
  const value = raw.trim();
  if (!value) return value;
  return value.startsWith("+") ? value : `+${value}`;
}

async function resolveUser(ctx: Context): Promise<User | null> {
  const from = ctx.from;
  if (!from) return null;
  const user = upsertTelegramUser({
    id: from.id,
    username: from.username,
    first_name: from.first_name,
    last_name: from.last_name,
  });
  return applyEnvAdminRole(user);
}

function appKeyboard() {
  return new InlineKeyboard()
    .webApp("Открыть приложение", appUrl())
    .row()
    .text("Ближайшие турниры", "menu:tournaments")
    .text("Помощь", "menu:help");
}

function formatText() {
  return [
    "🃏 <b>Как проходит турнир</b>",
    "",
    "<b>1. Анонс.</b> Бот присылает уведомление о новом турнире.",
    "<b>2. Регистрация.</b> Вы записываетесь в мини-приложении.",
    "<b>3. Взнос.</b> Оплачиваете участие онлайн — место закрепляется.",
    "<b>4. Игра.</b> Приходите к указанному времени и месту с документом.",
    "",
    "Турниры федерации проводятся с 18 лет. Участие — спортивный покер без ставок на реальные деньги вне турнирного взноса.",
  ].join("\n");
}

async function promptName(ctx: Context, user: User) {
  setOnboardingStep(user.id, "name");
  await ctx.reply(
    [
      "♠️ <b>Федерация спортивного покера — Мурманск</b>",
      "",
      "Здесь вы регистрируетесь на турниры, оплачиваете взнос и следите за статистикой.",
      "",
      "<b>Шаг 1 из 3 — знакомство</b>",
      "Напишите ФИО полностью, как в документах.",
      "",
      "<i>Например: Иванов Иван Иванович</i>",
    ].join("\n"),
    { parse_mode: "HTML" },
  );
}

async function promptBirthDate(ctx: Context, user: User) {
  setOnboardingStep(user.id, "birth_date");
  await ctx.reply(
    [
      "<b>Шаг 2 из 3 — дата рождения</b>",
      "",
      "Напишите дату в формате <b>ДД.ММ.ГГГГ</b>.",
      "Например: <i>12.03.1994</i>",
      "",
      "Участие в турнирах возможно с 18 лет.",
    ].join("\n"),
    { parse_mode: "HTML" },
  );
}

async function promptConsent(ctx: Context, user: User) {
  setOnboardingStep(user.id, "consent");
  await ctx.reply(
    [
      "<b>Шаг 3 из 3 — согласие</b>",
      "",
      "Для участия в турнирах федерации нужно согласие на обработку персональных данных (152-ФЗ).",
      "",
      "Данные хранятся в защищённом виде и используются только для регистрации на турниры и ведения статистики.",
    ].join("\n"),
    {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard()
        .text("✅ Согласен", "consent:yes")
        .row()
        .text("Не согласен", "consent:no"),
    },
  );
}

async function continueOnboarding(ctx: Context, user: User) {
  if (!user.fullName) {
    await promptName(ctx, user);
    return;
  }
  if (!user.birthDate) {
    await promptBirthDate(ctx, user);
    return;
  }
  if (!user.consentAt) {
    await promptConsent(ctx, user);
    return;
  }
  await sendMainMenu(ctx);
}

async function sendMainMenu(ctx: Context) {
  const user = ctx.from ? findUserByTelegramId(ctx.from.id) : null;
  await ctx.reply(
    [
      `♠️ <b>${BRAND.shortName}</b>`,
      "",
      user
        ? `Здравствуйте, <b>${escapeHtml(user.fullName ?? user.firstName ?? "участник")}</b>.`
        : "",
      "Регистрация на турниры, взносы и статистика — в мини-приложении.",
      "",
      "/tournaments — ближайшие турниры",
      "/help — помощь",
    ]
      .filter(Boolean)
      .join("\n"),
    { parse_mode: "HTML", reply_markup: appKeyboard() },
  );
}

async function sendTournamentInvite(ctx: Context, tournamentId: string) {
  const tournament = findTournamentById(tournamentId);
  if (!tournament) {
    await ctx.reply("Турнир не найден или уже удалён.");
    return;
  }

  await ctx.reply(
    [
      "♠️ <b>Турнир федерации</b>",
      "",
      `<b>${escapeHtml(tournament.title)}</b>`,
      `📅 ${formatDateTime(tournament.startsAt)} МСК`,
      `📍 ${escapeHtml(tournament.venue)}`,
      `💵 Взнос: ${formatMoney(tournament.buyIn)}`,
      `👥 Свободно мест: ${tournament.seatsLeft} из ${tournament.maxPlayers}`,
      "",
      escapeHtml(tournament.description.slice(0, 300)),
    ].join("\n"),
    {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard().webApp(
        "Открыть турнир",
        `${appUrl()}/tournaments/${tournament.id}`,
      ),
    },
  );
}

async function sendTournamentList(ctx: Context) {
  const tournaments = listTournaments({ scope: "upcoming", limit: 5 });

  if (tournaments.length === 0) {
    await ctx.reply(
      "Пока нет анонсированных турниров. Следите за сообщениями бота.",
    );
    return;
  }

  const keyboard = new InlineKeyboard();
  const lines: string[] = ["🗓 <b>Ближайшие турниры</b>", ""];

  tournaments.forEach(tournament => {
    lines.push(
      `<b>${escapeHtml(tournament.title)}</b> — ${formatDateTime(tournament.startsAt)} МСК`,
      `📍 ${escapeHtml(tournament.venue)} - взнос ${formatMoney(tournament.buyIn)}`,
      "",
    );
    const label =
      tournament.title.length > 40
        ? `${tournament.title.slice(0, 38)}…`
        : tournament.title;
    keyboard.row().webApp(label, `${appUrl()}/tournaments/${tournament.id}`);
  });

  await ctx.reply(lines.join("\n"), {
    parse_mode: "HTML",
    reply_markup: keyboard,
  });
}

async function handleText(ctx: Context, user: User) {
  const text = ctx.message?.text?.trim() ?? "";
  if (!text || text.startsWith("/")) return;

  if (isOnboarded(user)) {
    await sendMainMenu(ctx);
    return;
  }

  if (user.onboardingStep === "name" || !user.fullName) {
    const parsed = fullNameSchema.safeParse(text);
    if (!parsed.success) {
      await ctx.reply(
        `Не получилось сохранить имя: ${parsed.error.issues[0]?.message ?? "проверьте формат"}. Напишите ФИО полностью.`,
      );
      return;
    }

    setUserName(user.id, parsed.data);
    const updated = findUserByTelegramId(user.telegramId)!;
    await promptBirthDate(ctx, updated);
    return;
  }

  if (user.onboardingStep === "birth_date" || !user.birthDate) {
    const parsedDate = parseBirthDateInput(text);
    if (!parsedDate) {
      await ctx.reply(
        "Не понял дату. Напишите в формате ДД.ММ.ГГГГ, например 12.03.1994.",
      );
      return;
    }

    const parsed = birthDateSchema.safeParse(parsedDate);
    if (!parsed.success) {
      await ctx.reply(
        parsed.error.issues[0]?.message ?? "Проверьте дату рождения.",
      );
      return;
    }

    setUserBirthDate(user.id, parsed.data);
    const updated = findUserByTelegramId(user.telegramId)!;
    await promptConsent(ctx, updated);
    return;
  }

  await promptConsent(ctx, user);
}

export function registerBotHandlers(bot: Bot) {
  bot.command("start", async ctx => {
    const user = await resolveUser(ctx);
    if (!user) return;

    if (user.status === "blocked") {
      await ctx.reply(
        "Доступ к федерации ограничен администратором. Если это ошибка — свяжитесь с организаторами.",
      );
      return;
    }

    const payload = ctx.match?.trim();

    if (!isOnboarded(user)) {
      await continueOnboarding(ctx, user);
      return;
    }

    await sendMainMenu(ctx);

    if (payload?.startsWith("t_")) {
      await sendTournamentInvite(ctx, payload);
    }
  });

  bot.command("app", async ctx => {
    const user = await resolveUser(ctx);
    if (!user) return;
    if (!isOnboarded(user)) {
      await continueOnboarding(ctx, user);
      return;
    }
    await ctx.reply("Откройте мини-приложение:", {
      reply_markup: new InlineKeyboard().webApp("Открыть приложение", appUrl()),
    });
  });

  bot.command("tournaments", async ctx => {
    const user = await resolveUser(ctx);
    if (!user) return;
    if (!isOnboarded(user)) {
      await continueOnboarding(ctx, user);
      return;
    }
    await sendTournamentList(ctx);
  });

  bot.command("admin", async ctx => {
    const user = await resolveUser(ctx);
    if (!user) return;
    if (user.role !== "admin") {
      await ctx.reply("Раздел доступен только администраторам федерации.");
      return;
    }
    await ctx.reply("Админ-панель открывается в мини-приложении:", {
      reply_markup: new InlineKeyboard().webApp(
        "Открыть админ-панель",
        `${appUrl()}/admin`,
      ),
    });
  });

  bot.command("help", async ctx => {
    await ctx.reply(
      [
        "<b>Помощь</b>",
        "",
        "/start — регистрация и главное меню",
        "/app — открыть мини-приложение",
        "/tournaments — ближайшие турниры",
        "",
        `Связь с федерацией: ${escapeHtml(BRAND.supportUrl)}`,
      ].join("\n"),
      { parse_mode: "HTML" },
    );
  });

  bot.on("message:contact", async ctx => {
    try {
      const contact = ctx.message.contact;
      const from = ctx.from;
      if (!contact || !from) return;

      if (contact.user_id !== from.id) {
        await ctx.reply(
          "Поделитесь, пожалуйста, своим номером — контакты других людей не подойдут.",
        );
        return;
      }

      const user = await resolveUser(ctx);
      if (!user) return;

      if (user.status === "blocked") {
        await ctx.reply("Доступ ограничен администратором федерации.");
        return;
      }

      const phone = normalizePhone(contact.phone_number);
      setUserPhone(user.id, phone);
      await ctx.reply(`📱 Телефон сохранён: <b>${escapeHtml(phone)}</b>`, {
        parse_mode: "HTML",
      });
    } catch (error) {
      console.error("[bot] contact error", error);
      await ctx
        .reply("Не получилось сохранить телефон. Попробуйте ещё раз.")
        .catch(() => undefined);
    }
  });

  bot.on("message:text", async ctx => {
    try {
      const user = await resolveUser(ctx);
      if (!user) return;
      if (user.status === "blocked") {
        await ctx.reply("Доступ ограничен администратором федерации.");
        return;
      }
      await handleText(ctx, user);
    } catch (error) {
      console.error("[bot] onboarding error", error);
      await ctx.reply(
        "Что-то пошло не так. Попробуйте ещё раз или напишите /start.",
      );
    }
  });

  bot.on("callback_query:data", async ctx => {
    const data = ctx.callbackQuery.data;
    const user = await resolveUser(ctx);

    if (!user) {
      await ctx.answerCallbackQuery();
      return;
    }

    if (data === "consent:yes") {
      setUserConsent(user.id);
      await ctx.answerCallbackQuery({ text: "Согласие сохранено" });
      await ctx
        .editMessageReplyMarkup({ reply_markup: undefined })
        .catch(() => undefined);
      const updated = findUserByTelegramId(user.telegramId)!;

      await ctx.reply(
        [
          "✅ <b>Регистрация завершена</b>",
          "",
          `Добро пожаловать, ${escapeHtml(updated.fullName ?? "участник")}!`,
          "",
          formatText(),
        ].join("\n"),
        { parse_mode: "HTML", reply_markup: appKeyboard() },
      );

      const upcoming = listTournaments({ scope: "upcoming", limit: 1 })[0];
      if (upcoming) {
        await ctx.reply(
          `Ближайший турнир: <b>${escapeHtml(upcoming.title)}</b> — ${formatDateTime(upcoming.startsAt)} МСК, ${formatTime(upcoming.startsAt)}.`,
          {
            parse_mode: "HTML",
            reply_markup: new InlineKeyboard().webApp(
              "Открыть турнир",
              `${appUrl()}/tournaments/${upcoming.id}`,
            ),
          },
        );
      }
      return;
    }

    if (data === "consent:no") {
      await ctx.answerCallbackQuery({
        text: "Без согласия регистрация невозможна",
      });
      await ctx.reply(
        "Без согласия на обработку персональных данных мы не можем зарегистрировать вас на турниры. Нажмите «Согласен», когда будете готовы.",
        {
          reply_markup: new InlineKeyboard()
            .text("✅ Согласен", "consent:yes")
            .row()
            .text("Не согласен", "consent:no"),
        },
      );
      return;
    }

    if (data === "menu:tournaments") {
      await ctx.answerCallbackQuery();
      await sendTournamentList(ctx);
      return;
    }

    if (data === "menu:help") {
      await ctx.answerCallbackQuery();
      await ctx.reply(
        [
          "<b>Помощь</b>",
          "",
          "Регистрация, оплата взноса и статистика — в мини-приложении.",
          `Связь с федерацией: ${escapeHtml(BRAND.supportUrl)}`,
        ].join("\n"),
        {
          parse_mode: "HTML",
          reply_markup: new InlineKeyboard().webApp(
            "Открыть приложение",
            appUrl(),
          ),
        },
      );
      return;
    }

    await ctx.answerCallbackQuery();
  });
}
