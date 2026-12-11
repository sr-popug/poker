import type { DatabaseSync } from "node:sqlite";

import { ENTRY_FEE } from "@/shared/config/app";

export function migrateDatabase(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      telegram_id INTEGER NOT NULL UNIQUE,
      username TEXT,
      first_name TEXT,
      last_name TEXT,
      photo_url TEXT,
      full_name TEXT,
      birth_date TEXT,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'member',
      status TEXT NOT NULL DEFAULT 'new',
      onboarding_step TEXT NOT NULL DEFAULT 'name',
      consent_at TEXT,
      blocked_at TEXT,
      block_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

    CREATE TABLE IF NOT EXISTS tournaments (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      starts_at TEXT NOT NULL,
      venue TEXT NOT NULL,
      buy_in INTEGER NOT NULL DEFAULT 0,
      max_players INTEGER NOT NULL DEFAULT 18,
      starting_stack INTEGER NOT NULL DEFAULT 75000,
      level_duration_min INTEGER NOT NULL DEFAULT 20,
      status TEXT NOT NULL DEFAULT 'announced',
      created_by TEXT,
      notified_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tournaments_starts_at ON tournaments(starts_at);
    CREATE INDEX IF NOT EXISTS idx_tournaments_status ON tournaments(status);

    CREATE TABLE IF NOT EXISTS registrations (
      id TEXT PRIMARY KEY,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      payment_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      confirmed_at TEXT,
      cancelled_at TEXT,
      UNIQUE(tournament_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_registrations_tournament
      ON registrations(tournament_id, status);
    CREATE INDEX IF NOT EXISTS idx_registrations_user
      ON registrations(user_id, status);

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      registration_id TEXT NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
      amount INTEGER NOT NULL,
      provider TEXT NOT NULL,
      provider_payment_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      confirmation_url TEXT,
      created_at TEXT NOT NULL,
      paid_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_payments_registration ON payments(registration_id);
    CREATE INDEX IF NOT EXISTS idx_payments_provider
      ON payments(provider, provider_payment_id);

    CREATE TABLE IF NOT EXISTS results (
      id TEXT PRIMARY KEY,
      tournament_id TEXT NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      place INTEGER NOT NULL,
      chips INTEGER NOT NULL DEFAULT 0,
      points INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE(tournament_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_results_user ON results(user_id);
    CREATE INDEX IF NOT EXISTS idx_results_tournament ON results(tournament_id, place);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Миграция с денежных призов на фишки: старые базы хранили prize.
  const resultColumns = db
    .prepare("PRAGMA table_info(results)")
    .all() as Array<{ name: string }>;

  if (!resultColumns.some((column) => column.name === "chips")) {
    db.exec("ALTER TABLE results ADD COLUMN chips INTEGER NOT NULL DEFAULT 0;");

    // Старые результаты не хранили фишки: распределяем общий стек турнира
    // по местам, чтобы у первого было больше всех.
    const legacy = db
      .prepare(
        `SELECT res.id, res.place,
                (SELECT COUNT(*) FROM results r2
                  WHERE r2.tournament_id = res.tournament_id) AS players,
                COALESCE(
                  (SELECT starting_stack FROM tournaments t
                    WHERE t.id = res.tournament_id),
                  0
                ) AS stack
         FROM results res`,
      )
      .all() as Array<{
      id: string;
      place: number;
      players: number;
      stack: number;
    }>;
    const updateChips = db.prepare("UPDATE results SET chips = ? WHERE id = ?");

    for (const row of legacy) {
      const players = Math.max(1, Number(row.players));
      const weight = Math.max(1, players - Number(row.place) + 1);
      const totalWeight = (players * (players + 1)) / 2;
      const chips = Math.round(
        (players * Number(row.stack) * weight) / totalWeight,
      );
      updateChips.run(chips, row.id);
    }
  }

  if (resultColumns.some((column) => column.name === "prize")) {
    db.exec("ALTER TABLE results DROP COLUMN prize;");
  }

  // Оплата взноса: фиксированная СБП-ссылка, подтверждение организатором.
  const paymentColumns = db
    .prepare("PRAGMA table_info(payments)")
    .all() as Array<{ name: string }>;

  if (paymentColumns.some((column) => column.name === "qr_payload")) {
    db.exec("ALTER TABLE payments DROP COLUMN qr_payload;");
  }

  db.exec("UPDATE payments SET provider = 'sbp' WHERE provider <> 'sbp';");
  db.prepare("UPDATE tournaments SET buy_in = ? WHERE buy_in <> ?").run(
    ENTRY_FEE,
    ENTRY_FEE,
  );

  db.exec("PRAGMA user_version = 4;");
}
