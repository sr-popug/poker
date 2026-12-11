import { rmSync } from "node:fs";
import { join } from "node:path";

async function main() {
  const reset = process.argv.includes("--reset");
  const file =
    process.env.DATABASE_PATH?.trim() ||
    join(process.cwd(), "data", "fsp-murmansk.db");

  if (reset) {
    for (const suffix of ["", "-wal", "-shm"]) {
      rmSync(`${file}${suffix}`, { force: true });
    }
    console.log(`[db] Удалена база ${file}`);
  }

  const { getDb } = await import("@/shared/lib/db/client");
  const db = getDb();

  const count = (table: string) => {
    const row = db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as {
      count: number;
    };
    return Number(row.count);
  };

  console.log(`[db] Файл: ${file}`);
  console.log(`[db] Пользователей: ${count("users")}`);
  console.log(`[db] Турниров: ${count("tournaments")}`);
  console.log(`[db] Регистраций: ${count("registrations")}`);
  console.log(`[db] Результатов: ${count("results")}`);
}

void main().catch((error) => {
  console.error("[db] Ошибка", error);
  process.exit(1);
});
