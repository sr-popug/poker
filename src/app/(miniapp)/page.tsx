import { HomeView } from "@/views/home/ui/home-view";

// Клиентское приложение с авторизацией на клиенте: рендерим по запросу.
export const instant = false;

export default function Page() {
  return <HomeView />;
}
