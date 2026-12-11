import "server-only";

import { getPaymentUrl } from "@/entities/payment/api/payment-settings";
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

/**
 * Оплата взноса по фиксированной СБП-ссылке федерации.
 * Перевод подтверждает организатор в админке.
 */
const sbpProvider: PaymentProvider = {
  name: "sbp",
  async createPayment({ paymentId }) {
    return {
      provider: "sbp",
      providerPaymentId: `sbp_${paymentId}`,
      confirmationUrl: getPaymentUrl(),
    };
  },
};

export function getPaymentProvider(): PaymentProvider {
  return sbpProvider;
}

export function getAppUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
