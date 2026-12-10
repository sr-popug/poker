import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminUserView } from "@/views/admin-user/ui/admin-user-view";
import { Skeleton } from "@/shared/ui/feedback";

export const metadata: Metadata = {
  title: "Участник",
};

// Динамический маршрут читает параметр на клиенте — рендерим по запросу.
export const instant = false;

function Fallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-7 w-24 rounded-full" />
      <Skeleton className="h-52 rounded-3xl" />
      <Skeleton className="h-32 rounded-3xl" />
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Fallback />}>
      <AdminUserView />
    </Suspense>
  );
}
