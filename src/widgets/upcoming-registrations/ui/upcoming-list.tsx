import Link from "next/link";
import { ChevronRight, CreditCard, Ticket } from "lucide-react";

import type { UserUpcomingRegistration } from "@/entities/user/model/types";
import { RegistrationStatusBadge } from "@/entities/registration/ui/registration-status-badge";
import { formatDateWithWeekday, formatTime } from "@/shared/lib/format/date";
import { formatMoney } from "@/shared/lib/format/money";
import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";

export function UpcomingList({
  registrations,
  title = "Мои записи",
}: {
  registrations: UserUpcomingRegistration[];
  title?: string;
}) {
  if (registrations.length === 0) return null;

  return (
    <Card variant="elevated" padding="none" className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Ticket className="size-4 text-gold-400" />
          <h2 className="text-[15px] font-bold tracking-[-0.02em]">{title}</h2>
        </div>
        <span className="text-[10px] uppercase tracking-[0.12em] text-muted">
          {registrations.length}
        </span>
      </div>

      <div className="divide-y divide-line/50">
        {registrations.map((registration) => {
          const pending = registration.registrationStatus === "pending_payment";
          return (
            <Link
              key={registration.registrationId}
              href={`/tournaments/${registration.tournamentId}`}
              className={cn(
                "flex items-center gap-3 px-4 py-3 transition-colors active:bg-white/[0.03]",
                pending && "bg-gold-400/[0.05]",
              )}
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl border",
                  pending
                    ? "border-gold-400/30 bg-gold-400/10 text-gold-300"
                    : "border-line bg-white/[0.03] text-muted",
                )}
              >
                {pending ? (
                  <CreditCard className="size-4" />
                ) : (
                  <Ticket className="size-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-semibold text-cream">
                  {registration.title}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  {formatDateWithWeekday(registration.startsAt)} ·{" "}
                  {formatTime(registration.startsAt)} МСК ·{" "}
                  {formatMoney(registration.buyIn)}
                </p>
                <div className="mt-1.5">
                  <RegistrationStatusBadge
                    status={registration.registrationStatus}
                    short
                  />
                </div>
              </div>
              <ChevronRight className="size-3.5 shrink-0 text-muted/40" />
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
