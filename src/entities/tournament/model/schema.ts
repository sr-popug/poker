import { z } from "zod";

import { MAX_PLAYERS, MIN_PLAYERS } from "@/shared/config/app";

export const createTournamentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Название слишком короткое")
    .max(80, "Максимум 80 символов"),
  description: z
    .string()
    .trim()
    .min(10, "Добавьте описание турнира")
    .max(2000, "Максимум 2000 символов"),
  startsAt: z
    .string()
    .datetime({ message: "Укажите дату и время" })
    .refine(
      (value) => new Date(value).getTime() > Date.now() + 5 * 60_000,
      "Дата должна быть в будущем",
    ),
  venue: z
    .string()
    .trim()
    .min(3, "Укажите место проведения")
    .max(160, "Максимум 160 символов"),
  buyIn: z.coerce
    .number()
    .int("Взнос указывается в рублях")
    .min(0, "Взнос не может быть отрицательным")
    .max(1_000_000, "Слишком большой взнос"),
  maxPlayers: z.coerce
    .number()
    .int()
    .min(MIN_PLAYERS, "Минимум 2 игрока")
    .max(MAX_PLAYERS, `Максимум ${MAX_PLAYERS} игроков`),
  startingStack: z.coerce
    .number()
    .int()
    .min(1_000, "Минимум 1 000 фишек")
    .max(1_000_000, "Слишком большой стек"),
  levelDurationMin: z.coerce
    .number()
    .int()
    .min(5, "Минимум 5 минут")
    .max(60, "Максимум 60 минут"),
  notify: z.boolean().default(true),
});

export const blockUserSchema = z.object({
  blocked: z.boolean(),
  reason: z
    .string()
    .trim()
    .max(300)
    .nullish()
    .transform((value) => value || null),
});

export const resultsSchema = z.object({
  results: z
    .array(
      z.object({
        userId: z.string().min(1),
        chips: z.coerce
          .number()
          .int("Фишки указываются целым числом")
          .min(0, "Фишки не могут быть отрицательными")
          .max(100_000_000, "Слишком много фишек"),
      }),
    )
    .min(1, "Добавьте хотя бы один результат")
    .refine(
      (rows) => new Set(rows.map((row) => row.userId)).size === rows.length,
      "Участники не должны повторяться",
    ),
});

export type CreateTournamentInput = z.infer<typeof createTournamentSchema>;
