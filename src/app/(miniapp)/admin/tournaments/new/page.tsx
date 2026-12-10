import type { Metadata } from "next";

import { CreateTournamentView } from "@/views/admin-tournament-create/ui/create-tournament-view";

export const metadata: Metadata = {
  title: "Новый турнир",
};

// Клиентское приложение с авторизацией на клиенте: рендерим по запросу.
export const instant = false;

export default function Page() {
  return <CreateTournamentView />;
}
