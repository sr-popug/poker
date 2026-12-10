import type { UserStatus } from "../model/types";
import { Badge, type BadgeTone } from "@/shared/ui/badge";

const TONES: Record<UserStatus, { tone: BadgeTone; label: string }> = {
  new: { tone: "gold", label: "Новый" },
  active: { tone: "green", label: "Активен" },
  blocked: { tone: "red", label: "Заблокирован" },
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const config = TONES[status];
  return (
    <Badge tone={config.tone} dot>
      {config.label}
    </Badge>
  );
}
