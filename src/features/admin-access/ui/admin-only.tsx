"use client";

import Link from "next/link";
import { ShieldX } from "lucide-react";
import type { ReactNode } from "react";

import { useAuth } from "@/features/auth-telegram/model/auth-context";
import { EmptyState } from "@/shared/ui/feedback";

/** Показывает содержимое только администраторам федерации. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { me } = useAuth();

  if (!me?.isAdmin) {
    return (
      <EmptyState
        icon={ShieldX}
        title="Раздел только для администраторов"
        description="Если вам нужен доступ, свяжитесь с организаторами федерации."
        action={
          <Link
            href="/"
            className="rounded-2xl border border-line bg-white/[0.04] px-4 py-2.5 text-[12.5px] font-semibold text-cream"
          >
            На главную
          </Link>
        }
      />
    );
  }

  return <>{children}</>;
}
