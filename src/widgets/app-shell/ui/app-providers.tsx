"use client";

import type { ReactNode } from "react";

import { AuthProvider } from "@/features/auth-telegram/model/auth-context";
import { ToastProvider } from "@/shared/ui/toast";

/** Клиентские провайдеры мини-приложения: авторизация и уведомления. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>{children}</AuthProvider>
    </ToastProvider>
  );
}
