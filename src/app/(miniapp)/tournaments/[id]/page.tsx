import type { Metadata } from "next";
import { Suspense } from "react";

import { TournamentDetailView } from "@/views/tournament-detail/ui/tournament-detail-view";
import { Skeleton } from "@/shared/ui/feedback";

export const metadata: Metadata = {
  title: "Турнир",
};

// Динамический маршрут читает параметр на клиенте — рендерим по запросу.
export const instant = false;

function Fallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-28 rounded-full" />
      <Skeleton className="h-44 rounded-[28px]" />
      <Skeleton className="h-52 rounded-3xl" />
      <Skeleton className="h-40 rounded-3xl" />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Fallback />}>
      <TournamentDetailView />
    </Suspense>
  );
}
