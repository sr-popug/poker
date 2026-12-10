import type { Metadata } from "next";

import { ProfileView } from "@/views/profile/ui/profile-view";

export const metadata: Metadata = {
  title: "Профиль",
};

// Клиентское приложение с авторизацией на клиенте: рендерим по запросу.
export const instant = false;

export default function Page() {
  return <ProfileView />;
}
