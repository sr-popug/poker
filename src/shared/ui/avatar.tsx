import { getUserInitials } from "@/entities/user/model/types";
import { cn } from "@/shared/lib/cn";

const SIZES = {
  xs: "size-8 text-[11px]",
  sm: "size-10 text-[13px]",
  md: "size-12 text-[15px]",
  lg: "size-16 text-[20px]",
  xl: "size-24 text-[30px]",
} as const;

interface AvatarProps {
  name: string;
  photoUrl?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
  ring?: boolean;
}

export function Avatar({
  name,
  photoUrl,
  size = "md",
  className,
  ring = false,
}: AvatarProps) {
  return (
    <div
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-white/10 bg-gradient-to-br from-gold-500/25 via-felt-700 to-felt-900 font-bold text-gold-200",
        SIZES[size],
        ring && "ring-2 ring-gold-400/40 ring-offset-2 ring-offset-felt-900",
        className,
      )}
      style={
        photoUrl
          ? {
              backgroundImage: `url("${photoUrl}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
      aria-label={name}
    >
      {!photoUrl ? <span>{getUserInitials(name)}</span> : null}
    </div>
  );
}
