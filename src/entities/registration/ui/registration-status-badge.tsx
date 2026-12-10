import type { RegistrationStatus } from "../model/types";
import { REGISTRATION_STATUS_LABEL } from "../model/types";
import { Badge, type BadgeTone } from "@/shared/ui/badge";

const TONES: Record<RegistrationStatus, BadgeTone> = {
  pending_payment: "gold",
  confirmed: "green",
  waitlist: "blue",
  cancelled: "red",
};

const SHORT_LABEL: Record<RegistrationStatus, string> = {
  pending_payment: "Ожидает оплаты",
  confirmed: "Зарегистрирован",
  waitlist: "Лист ожидания",
  cancelled: "Отменена",
};

export function RegistrationStatusBadge({
  status,
  short = false,
}: {
  status: RegistrationStatus;
  short?: boolean;
}) {
  return (
    <Badge tone={TONES[status]} dot>
      {short ? SHORT_LABEL[status] : REGISTRATION_STATUS_LABEL[status]}
    </Badge>
  );
}
