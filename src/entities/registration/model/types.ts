import type { Payment } from "@/entities/payment/model/types";

export interface RegistrationResult {
  registration: Registration;
  payment: Payment | null;
  waitlisted: boolean;
}

export type RegistrationStatus =
  | "pending_payment"
  | "confirmed"
  | "waitlist"
  | "cancelled";

export interface Registration {
  id: string;
  tournamentId: string;
  userId: string;
  status: RegistrationStatus;
  paymentId: string | null;
  createdAt: string;
  confirmedAt: string | null;
}

export const REGISTRATION_STATUS_LABEL: Record<RegistrationStatus, string> = {
  pending_payment: "Ожидает оплаты",
  confirmed: "Вы записаны",
  waitlist: "Лист ожидания",
  cancelled: "Отменена",
};
