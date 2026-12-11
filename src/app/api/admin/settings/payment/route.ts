import { z } from "zod";

import {
  apiErrorResponse,
  parse,
  readJson,
} from "@/shared/api/server";
import {
  getPaymentUrl,
  setPaymentUrl,
} from "@/entities/payment/api/payment-settings";
import { requireAdmin } from "@/features/auth-telegram/api/session";

const paymentUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .max(500, "Слишком длинная ссылка")
    .refine(
      (value) => /^https?:\/\/\S+$/i.test(value),
      "Укажите ссылку вида https://…",
    ),
});

/** Ссылка на оплату взноса, редактируемая в админ-панели. */
export async function GET() {
  try {
    await requireAdmin();
    return Response.json({ url: getPaymentUrl() });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = parse(paymentUrlSchema, await readJson(request));
    return Response.json({ url: setPaymentUrl(body.url) });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
