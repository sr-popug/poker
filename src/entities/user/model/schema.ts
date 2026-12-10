import { z } from "zod";

import { BRAND } from "@/shared/config/app";
import { calculateAge } from "@/shared/lib/format/date";

export const fullNameSchema = z
  .string()
  .trim()
  .min(5, "Укажите ФИО полностью")
  .max(120, "Слишком длинное имя")
  .refine((value) => value.split(/\s+/).length >= 2, "Укажите имя и фамилию");

export const birthDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Дата в формате ГГГГ-ММ-ДД")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, "Некорректная дата")
  .refine(
    (value) => calculateAge(value) >= BRAND.minAge,
    `Участие возможно с ${BRAND.minAge} лет`,
  )
  .refine((value) => calculateAge(value) < 110, "Проверьте дату рождения");

export const onboardingSchema = z.object({
  fullName: fullNameSchema,
  birthDate: birthDateSchema,
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((value) => value || null),
  consent: z.literal(true, {
    message: "Без согласия на обработку данных регистрация невозможна",
  }),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
