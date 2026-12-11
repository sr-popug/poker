import type { DatabaseSync } from "node:sqlite";

import {
  DEFAULT_STARTING_STACK,
  DEFAULT_VENUE,
  ENTRY_FEE,
} from "@/shared/config/app";
import { calculateTournamentPoints } from "@/shared/lib/rating";

/**
 * Демо-данные для локального запуска и презентации.
 * Заполняются один раз, если база пустая.
 */
export function seedDemoData(db: DatabaseSync) {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
    count: number;
  };
  if (existing.count > 0) return;

  const now = new Date();
  const iso = (offsetDays = 0, offsetMinutes = 0) =>
    new Date(
      now.getTime() + offsetDays * 86_400_000 + offsetMinutes * 60_000,
    ).toISOString();

  const mskDate = (daysAhead: number, hour: number, minute = 0) => {
    const shifted = new Date(now.getTime() + 3 * 3_600_000);
    return new Date(
      Date.UTC(
        shifted.getUTCFullYear(),
        shifted.getUTCMonth(),
        shifted.getUTCDate() + daysAhead,
        hour - 3,
        minute,
      ),
    ).toISOString();
  };

  const users = [
    {
      id: "u-anton",
      tg: 900000001,
      username: "anton_sever",
      first: "Антон",
      last: "Северов",
      full: "Северов Антон Дмитриевич",
      birth: "1994-03-12",
      role: "admin",
      status: "active",
    },
    {
      id: "u-maria",
      tg: 900000002,
      username: "maria_kov",
      first: "Мария",
      last: "Ковалёва",
      full: "Ковалёва Мария Сергеевна",
      birth: "1997-07-21",
      role: "member",
      status: "active",
    },
    {
      id: "u-dmitry",
      tg: 900000003,
      username: "d_egorov",
      first: "Дмитрий",
      last: "Егоров",
      full: "Егоров Дмитрий Павлович",
      birth: "1990-11-02",
      role: "member",
      status: "active",
    },
    {
      id: "u-ilya",
      tg: 900000004,
      username: "ilya_sokol",
      first: "Илья",
      last: "Соколов",
      full: "Соколов Илья Андреевич",
      birth: "2001-04-18",
      role: "member",
      status: "active",
    },
    {
      id: "u-olga",
      tg: 900000005,
      username: "olga_miron",
      first: "Ольга",
      last: "Миронова",
      full: "Миронова Ольга Викторовна",
      birth: "1995-09-30",
      role: "member",
      status: "active",
    },
    {
      id: "u-artem",
      tg: 900000006,
      username: "artem_lebedev",
      first: "Артём",
      last: "Лебедев",
      full: "Лебедев Артём Олегович",
      birth: "1988-01-25",
      role: "member",
      status: "active",
    },
    {
      id: "u-new",
      tg: 900000007,
      username: "poker_new",
      first: "Никита",
      last: "Волков",
      full: null,
      birth: null,
      role: "member",
      status: "new",
    },
    {
      id: "u-blocked",
      tg: 900000008,
      username: "rule_breaker",
      first: "Сергей",
      last: "Крылов",
      full: "Крылов Сергей Игоревич",
      birth: "1992-06-14",
      role: "member",
      status: "blocked",
    },
  ] as const;

  const insertUser = db.prepare(`
    INSERT INTO users (
      id, telegram_id, username, first_name, last_name, full_name, birth_date,
      role, status, onboarding_step, consent_at, blocked_at, block_reason,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const user of users) {
    const onboarded = Boolean(user.full && user.birth);
    insertUser.run(
      user.id,
      user.tg,
      user.username,
      user.first,
      user.last,
      user.full,
      user.birth,
      user.role,
      user.status,
      onboarded ? "done" : "name",
      onboarded ? iso(-40) : null,
      user.status === "blocked" ? iso(-3) : null,
      user.status === "blocked" ? "Нарушение турнирного регламента" : null,
      iso(-60),
      iso(-1),
    );
  }

  const tournaments = [
    {
      id: "t-friday",
      title: "Пятничный турнир 3K",
      description:
        "Классический турнир федерации с поздней регистрацией до 19:20. Стартовый стек 75 000, уровни по 20 минут. Взнос — только за участие, денежных призов нет: победитель определяется по количеству фишек.",
      startsAt: mskDate(2, 19),
      venue: DEFAULT_VENUE,
      buyIn: ENTRY_FEE,
      max: 27,
      stack: DEFAULT_STARTING_STACK,
      level: 20,
      status: "announced",
    },
    {
      id: "t-deep",
      title: "Deep Stack 20K",
      description:
        "Турнир для любителей глубоких стеков: 75 000 фишек и уровни по 25 минут. Идеален для отработки постфлоп-решений и длинных сессий.",
      startsAt: mskDate(6, 18, 30),
      venue: DEFAULT_VENUE,
      buyIn: ENTRY_FEE,
      max: 18,
      stack: DEFAULT_STARTING_STACK,
      level: 25,
      status: "announced",
    },
    {
      id: "t-sunday",
      title: "Воскресный турнир 2K",
      description:
        "Быстрый воскресный турнир для тех, кто хочет сыграть вечер после выходных. 75 000 фишек, уровни по 15 минут.",
      startsAt: mskDate(-7, 17),
      venue: DEFAULT_VENUE,
      buyIn: ENTRY_FEE,
      max: 30,
      stack: DEFAULT_STARTING_STACK,
      level: 15,
      status: "finished",
    },
    {
      id: "t-main",
      title: "Кубок Мурманска — этап 1",
      description:
        "Первый этап серии «Кубок Мурманска». Очки идут в рейтинг федерации, победитель получает приглашение на финальный этап.",
      startsAt: mskDate(-14, 19),
      venue: DEFAULT_VENUE,
      buyIn: ENTRY_FEE,
      max: 45,
      stack: DEFAULT_STARTING_STACK,
      level: 20,
      status: "finished",
    },
    {
      id: "t-summer",
      title: "Летний кубок федерации",
      description:
        "Открытый турнир федерации в честь начала летнего сезона. Победитель определяется по количеству фишек на финише.",
      startsAt: mskDate(-30, 18),
      venue: DEFAULT_VENUE,
      buyIn: ENTRY_FEE,
      max: 36,
      stack: DEFAULT_STARTING_STACK,
      level: 20,
      status: "finished",
    },
    {
      id: "t-night",
      title: "Ночной Deep Stack",
      description:
        "Демонстрационный турнир для трансляции на телевизор: таймер уровней, текущие блайнды, стартовый стек и количество участников обновляются автоматически.",
      startsAt: iso(0, -42),
      venue: DEFAULT_VENUE,
      buyIn: ENTRY_FEE,
      max: 24,
      stack: DEFAULT_STARTING_STACK,
      level: 15,
      status: "running",
    },
  ];

  const insertTournament = db.prepare(`
    INSERT INTO tournaments (
      id, title, description, starts_at, venue, buy_in, max_players,
      starting_stack, level_duration_min, status, created_by, notified_at,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const tournament of tournaments) {
    insertTournament.run(
      tournament.id,
      tournament.title,
      tournament.description,
      tournament.startsAt,
      tournament.venue,
      tournament.buyIn,
      tournament.max,
      tournament.stack,
      tournament.level,
      tournament.status,
      "u-anton",
      tournament.status === "announced" ? iso(-1) : null,
      iso(-20),
      iso(-1),
    );
  }

  const registrations: Array<{
    id: string;
    tournament: string;
    user: string;
    status: string;
    payment?: string;
  }> = [
    { id: "reg-fr-anton", tournament: "t-friday", user: "u-anton", status: "confirmed" },
    { id: "reg-fr-maria", tournament: "t-friday", user: "u-maria", status: "confirmed" },
    { id: "reg-fr-dmitry", tournament: "t-friday", user: "u-dmitry", status: "confirmed" },
    { id: "reg-fr-artem", tournament: "t-friday", user: "u-artem", status: "confirmed" },
    {
      id: "reg-fr-ilya",
      tournament: "t-friday",
      user: "u-ilya",
      status: "pending_payment",
      payment: "pay-demo-pending",
    },
    { id: "reg-deep-maria", tournament: "t-deep", user: "u-maria", status: "confirmed" },
    { id: "reg-deep-dmitry", tournament: "t-deep", user: "u-dmitry", status: "confirmed" },
    { id: "reg-deep-olga", tournament: "t-deep", user: "u-olga", status: "waitlist" },
    { id: "reg-night-anton", tournament: "t-night", user: "u-anton", status: "confirmed" },
    { id: "reg-night-maria", tournament: "t-night", user: "u-maria", status: "confirmed" },
    { id: "reg-night-dmitry", tournament: "t-night", user: "u-dmitry", status: "confirmed" },
    { id: "reg-night-ilya", tournament: "t-night", user: "u-ilya", status: "confirmed" },
    { id: "reg-night-olga", tournament: "t-night", user: "u-olga", status: "confirmed" },
    { id: "reg-night-artem", tournament: "t-night", user: "u-artem", status: "confirmed" },
    { id: "reg-main-anton", tournament: "t-main", user: "u-anton", status: "confirmed" },
    { id: "reg-main-maria", tournament: "t-main", user: "u-maria", status: "confirmed" },
    { id: "reg-main-dmitry", tournament: "t-main", user: "u-dmitry", status: "confirmed" },
    { id: "reg-main-ilya", tournament: "t-main", user: "u-ilya", status: "confirmed" },
    { id: "reg-main-olga", tournament: "t-main", user: "u-olga", status: "confirmed" },
    { id: "reg-main-artem", tournament: "t-main", user: "u-artem", status: "confirmed" },
    { id: "reg-sun-maria", tournament: "t-sunday", user: "u-maria", status: "confirmed" },
    { id: "reg-sun-anton", tournament: "t-sunday", user: "u-anton", status: "confirmed" },
    { id: "reg-sun-artem", tournament: "t-sunday", user: "u-artem", status: "confirmed" },
    { id: "reg-sun-dmitry", tournament: "t-sunday", user: "u-dmitry", status: "confirmed" },
    { id: "reg-sun-olga", tournament: "t-sunday", user: "u-olga", status: "confirmed" },
    { id: "reg-sum-maria", tournament: "t-summer", user: "u-maria", status: "confirmed" },
    { id: "reg-sum-dmitry", tournament: "t-summer", user: "u-dmitry", status: "confirmed" },
    { id: "reg-sum-anton", tournament: "t-summer", user: "u-anton", status: "confirmed" },
    { id: "reg-sum-ilya", tournament: "t-summer", user: "u-ilya", status: "confirmed" },
    { id: "reg-sum-olga", tournament: "t-summer", user: "u-olga", status: "confirmed" },
  ];

  const insertRegistration = db.prepare(`
    INSERT INTO registrations (
      id, tournament_id, user_id, status, payment_id, created_at, updated_at, confirmed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const registration of registrations) {
    insertRegistration.run(
      registration.id,
      registration.tournament,
      registration.user,
      registration.status,
      registration.payment ?? null,
      iso(-8),
      iso(-8),
      registration.status === "confirmed" ? iso(-8) : null,
    );
  }

  db.prepare(`
    INSERT INTO payments (
      id, user_id, tournament_id, registration_id, amount, provider,
      provider_payment_id, status, confirmation_url, created_at, paid_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    "pay-demo-pending",
    "u-ilya",
    "t-friday",
    "reg-fr-ilya",
    ENTRY_FEE,
    "sbp",
    "sbp-demo-pending",
    "pending",
    null,
    iso(-1),
    null,
  );

  const results: Array<{
    tournament: string;
    rows: Array<[user: string, place: number, chips: number]>;
  }> = [
    {
      tournament: "t-main",
      rows: [
        ["u-anton", 1, 150000],
        ["u-maria", 2, 100000],
        ["u-dmitry", 3, 70000],
        ["u-ilya", 4, 55000],
        ["u-olga", 5, 45000],
        ["u-artem", 6, 30000],
      ],
    },
    {
      tournament: "t-sunday",
      rows: [
        ["u-maria", 1, 130000],
        ["u-anton", 2, 90000],
        ["u-artem", 3, 65000],
        ["u-dmitry", 4, 50000],
        ["u-olga", 5, 40000],
      ],
    },
    {
      tournament: "t-summer",
      rows: [
        ["u-maria", 1, 125000],
        ["u-dmitry", 2, 85000],
        ["u-anton", 3, 70000],
        ["u-ilya", 4, 55000],
        ["u-olga", 5, 40000],
      ],
    },
  ];

  const insertResult = db.prepare(`
    INSERT INTO results (id, tournament_id, user_id, place, chips, points, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const group of results) {
    const players = group.rows.length;
    group.rows.forEach(([user, place, chips]) => {
      insertResult.run(
        `res-${group.tournament}-${user}`,
        group.tournament,
        user,
        place,
        chips,
        calculateTournamentPoints(place, players),
        iso(-7),
      );
    });
  }
}
