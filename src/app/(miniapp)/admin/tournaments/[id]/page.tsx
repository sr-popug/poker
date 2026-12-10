import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminTournamentView } from "@/views/admin-tournament/ui/admin-tournament-view";
import { Skeleton } from "@/shared/ui/feedback";

export const metadata: Metadata = {
  title: "Управление турниром",
};

// Динамический маршрут читает параметр на клиенте — рендерим по запросу.
export const instant = false;

function Fallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-28 rounded-full" />
      <Skeleton className="h-48 rounded-3xl" />
      <Skeleton className="h-40 rounded-3xl" />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Fallback />}>
      <AdminTournamentView />
    </Suspense>
  );
}
