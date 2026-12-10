import type { Metadata } from "next";

import { AdminDashboardView } from "@/views/admin-dashboard/ui/admin-dashboard-view";

export const metadata: Metadata = {
  title: "Админ-панель",
};

// Клиентское приложение с авторизацией на клиенте: рендерим по запросу.
export const instant = false;

export default function Page() {
  return <AdminDashboardView />;
}
