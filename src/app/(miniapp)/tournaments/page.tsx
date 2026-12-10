import type { Metadata } from "next";

import { TournamentsView } from "@/views/tournaments/ui/tournaments-view";

export const metadata: Metadata = {
  title: "Турниры",
};

// Клиентское приложение с авторизацией на клиенте: рендерим по запросу.
export const instant = false;

export default function Page() {
  return <TournamentsView />;
}
