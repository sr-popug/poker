import type { TournamentStatus } from "@/entities/tournament/model/types";
import { Badge, type BadgeTone } from "@/shared/ui/badge";
import { TOURNAMENT_STATUS_LABEL } from "@/shared/config/app";

const TONES: Record<TournamentStatus, BadgeTone> = {
  announced: "green",
  registration_closed: "gold",
  running: "blue",
  finished: "neutral",
  cancelled: "red",
};

export function TournamentStatusBadge({
  status,
  dot = true,
}: {
  status: TournamentStatus;
  dot?: boolean;
}) {
  return (
    <Badge tone={TONES[status]} dot={dot}>
      {TOURNAMENT_STATUS_LABEL[status]}
    </Badge>
  );
}
