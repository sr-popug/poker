import { Hourglass, Users } from "lucide-react";

import type { PublicParticipant } from "@/entities/tournament/model/types";
import { Avatar } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { formatPlayers } from "@/shared/lib/format/date";

export function ParticipantsList({
  participants,
  currentUserId,
}: {
  participants: PublicParticipant[];
  currentUserId?: string;
}) {
  const confirmed = participants.filter(
    (participant) => participant.registrationStatus === "confirmed",
  );
  const waitlist = participants.filter(
    (participant) => participant.registrationStatus === "waitlist",
  );
  const pending = participants.filter(
    (participant) => participant.registrationStatus === "pending_payment",
  );

  return (
    <Card variant="elevated" padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-gold-400" />
          <h2 className="text-[15px] font-bold tracking-[-0.02em]">Участники</h2>
        </div>
        <span className="text-[11px] text-muted">
          {formatPlayers(confirmed.length)}
        </span>
      </div>

      {confirmed.length === 0 ? (
        <p className="px-4 py-5 text-[12.5px] text-muted">
          Пока никто не зарегистрировался. Займите первое место в списке.
        </p>
      ) : (
        <div className="divide-y divide-line/50">
          {confirmed.map((participant, index) => (
            <div
              key={participant.userId}
              className="flex items-center gap-3 px-4 py-2.5"
            >
              <span className="tnum w-5 text-[11px] text-muted/60">
                {index + 1}
              </span>
              <Avatar
                name={participant.fullName}
                photoUrl={participant.photoUrl}
                size="xs"
              />
              <p className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-cream">
                {participant.fullName}
                {participant.userId === currentUserId ? (
                  <span className="ml-1.5 text-[10px] font-bold text-gold-300">
                    вы
                  </span>
                ) : null}
              </p>
              {participant.place ? (
                <Badge tone={participant.place === 1 ? "gold" : "neutral"}>
                  {participant.place} место
                </Badge>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {pending.length > 0 ? (
        <div className="flex items-center justify-between border-t border-line/70 px-4 py-2.5 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Hourglass className="size-3.5 text-gold-400" />
            Ожидают оплату
          </span>
          <span>{pending.length}</span>
        </div>
      ) : null}

      {waitlist.length > 0 ? (
        <div className="border-t border-line/70 px-4 py-2.5 text-[11px] text-muted">
          В листе ожидания: {waitlist.length}
        </div>
      ) : null}
    </Card>
  );
}
