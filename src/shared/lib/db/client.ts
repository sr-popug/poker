import "server-only";

import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { migrateDatabase } from "./migrate";
import { seedDemoData } from "./seed";

export type DbParam = string | number | null;

type DatabaseHolder = typeof globalThis & {
  __fspDatabase?: DatabaseSync;
};

const holder = globalThis as DatabaseHolder;

function createDatabase() {
  const file =
    process.env.DATABASE_PATH?.trim() ||
    join(process.cwd(), "data", "fsp-murmansk.db");

  mkdirSync(dirname(file), { recursive: true });

  const db = new DatabaseSync(file, {
    enableForeignKeyConstraints: true,
    timeout: 5_000,
  });

  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  migrateDatabase(db);

  const shouldSeed =
    process.env.NODE_ENV !== "production" && process.env.SEED_DEMO !== "false";

  if (shouldSeed) {
    seedDemoData(db);
  }

  return db;
}

/**
 * Одно соединение на процесс. В dev-режиме Turbopack перезагружает модули,
 * поэтому соединение кешируется в globalThis.
 */
export function getDb(): DatabaseSync {
  if (!holder.__fspDatabase) {
    holder.__fspDatabase = createDatabase();
  }
  return holder.__fspDatabase;
}

export function all<T>(sql: string, params: DbParam[] = []): T[] {
  const statement = getDb().prepare(sql);
  return statement.all(...params) as unknown as T[];
}

export function one<T>(sql: string, params: DbParam[] = []): T | undefined {
  const statement = getDb().prepare(sql);
  return statement.get(...params) as unknown as T | undefined;
}

export function run(sql: string, params: DbParam[] = []) {
  const statement = getDb().prepare(sql);
  return statement.run(...params);
}

export function transaction<T>(callback: () => T): T {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const result = callback();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
