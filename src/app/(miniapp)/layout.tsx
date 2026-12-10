import type { ReactNode } from "react";

import { AppProviders } from "@/widgets/app-shell/ui/app-providers";
import { AppShell } from "@/widgets/app-shell/ui/app-shell";

/**
 * Оболочка мини-приложения: авторизация, онбординг, нижняя навигация.
 * Контент загружается на клиенте, поэтому навигация не блокируется сервером.
 */
export const instant = false;

export default function MiniAppLayout({ children }: { children: ReactNode }) {
  return (
    <AppProviders>
      <AppShell>{children}</AppShell>
    </AppProviders>
  );
}
