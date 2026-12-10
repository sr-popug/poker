import type { PaymentStatus } from "../model/types";
import { PAYMENT_STATUS_LABEL } from "../model/types";
import { Badge, type BadgeTone } from "@/shared/ui/badge";

const TONES: Record<PaymentStatus, BadgeTone> = {
  pending: "gold",
  paid: "green",
  failed: "red",
  refunded: "blue",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge tone={TONES[status]} dot>
      {PAYMENT_STATUS_LABEL[status]}
    </Badge>
  );
}
