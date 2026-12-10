import "server-only";

import { HttpError } from "@/shared/api/server";
import type { PaymentProviderName } from "@/entities/payment/model/types";

export interface ProviderPayment {
  provider: PaymentProviderName;
  providerPaymentId: string;
  confirmationUrl: string | null;
}

export interface CreateProviderPaymentInput {
  paymentId: string;
  amount: number;
  description: string;
  returnUrl: string;
  metadata?: Record<string, string>;
}

export interface PaymentProvider {
  name: PaymentProviderName;
  createPayment(input: CreateProviderPaymentInput): Promise<ProviderPayment>;
}

const mockProvider: PaymentProvider = {
  name: "mock",
  async createPayment({ paymentId }) {
    return {
      provider: "mock",
      providerPaymentId: `mock_${paymentId}`,
      confirmationUrl: null,
    };
  },
};

const yookassaProvider: PaymentProvider = {
  name: "yookassa",
  async createPayment({ paymentId, amount, description, returnUrl, metadata }) {
    const shopId = process.env.YOOKASSA_SHOP_ID;
    const secretKey = process.env.YOOKASSA_SECRET_KEY;

    if (!shopId || !secretKey) {
      throw new HttpError(
        500,
        "Платёжный провайдер ЮKassa не настроен. Укажите YOOKASSA_SHOP_ID и YOOKASSA_SECRET_KEY.",
        "payment_not_configured",
      );
    }

    const auth = Buffer.from(`${shopId}:${secretKey}`).toString("base64");

    const response = await fetch("https://api.yookassa.ru/v3/payments", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
        "Idempotence-Key": paymentId,
      },
      body: JSON.stringify({
        amount: { value: amount.toFixed(2), currency: "RUB" },
        capture: true,
        confirmation: { type: "redirect", return_url: returnUrl },
        description,
        metadata: { paymentId, ...metadata },
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const body = await response.text();
      console.error("[yookassa] create payment failed", response.status, body);
      throw new HttpError(502, "Платёжный сервис временно недоступен");
    }

    const payload = (await response.json()) as {
      id: string;
      confirmation?: { confirmation_url?: string };
    };

    return {
      provider: "yookassa",
      providerPaymentId: payload.id,
      confirmationUrl: payload.confirmation?.confirmation_url ?? null,
    };
  },
};

export function getPaymentProvider(): PaymentProvider {
  return process.env.PAYMENT_PROVIDER === "yookassa"
    ? yookassaProvider
    : mockProvider;
}

export function isMockPaymentsEnabled() {
  return getPaymentProvider().name === "mock";
}

export function getAppUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
