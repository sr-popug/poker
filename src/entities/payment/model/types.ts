export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentProviderName = "mock" | "yookassa";

export interface Payment {
  id: string;
  userId: string;
  tournamentId: string;
  registrationId: string;
  amount: number;
  provider: PaymentProviderName;
  providerPaymentId: string | null;
  status: PaymentStatus;
  confirmationUrl: string | null;
  createdAt: string;
  paidAt: string | null;
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "Ожидает оплаты",
  paid: "Оплачено",
  failed: "Ошибка оплаты",
  refunded: "Возврат",
};
