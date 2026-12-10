import { getDisplayName } from "@/entities/user/model/types";
import type { User } from "@/entities/user/model/types";
import { Avatar } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Card } from "@/shared/ui/card";
import { ShieldCheck, Spade } from "lucide-react";
import { formatDateShort } from "@/shared/lib/format/date";

export function ProfileHeader({
  user,
  rank,
}: {
  user: User;
  rank?: number | null;
}) {
  return (
    <Card
      variant="elevated"
      padding="none"
      className="overflow-hidden rounded-[28px]"
    >
      <div className="relative h-24 bg-[radial-gradient(280px_120px_at_20%_0%,rgba(229,186,112,0.28),transparent_70%),linear-gradient(135deg,#123024_0%,#0a1912_65%)]">
        <Spade
          className="absolute -right-4 -top-3 size-32 rotate-12 text-gold-300/[0.07]"
          fill="currentColor"
        />
        <div className="absolute left-4 top-4 flex items-center gap-2">
          <Badge tone="gold" icon={<ShieldCheck className="size-3" />}>
            Участник федерации
          </Badge>
          {rank ? <Badge tone="green">#{rank} в рейтинге</Badge> : null}
        </div>
      </div>

      <div className="relative px-4 pb-4">
        <Avatar
          name={getDisplayName(user)}
          photoUrl={user.photoUrl}
          size="xl"
          ring
          className="-mt-10"
        />
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold leading-tight tracking-[-0.03em] text-cream">
              {getDisplayName(user)}
            </h1>
            <p className="mt-0.5 text-[12.5px] text-muted">
              {user.username ? `@${user.username}` : "Telegram-профиль"}
            </p>
          </div>
          {user.role === "admin" ? (
            <Badge tone="gold" icon={<ShieldCheck className="size-3" />}>
              Администратор
            </Badge>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line/70 pt-3 text-[11px] text-muted">
          {user.birthDate ? (
            <span>Дата рождения: {formatDateShort(user.birthDate)}</span>
          ) : null}
          <span>
            В федерации с {new Intl.DateTimeFormat("ru-RU", {
              month: "long",
              year: "numeric",
            }).format(new Date(user.createdAt))}
          </span>
        </div>
      </div>
    </Card>
  );
}
