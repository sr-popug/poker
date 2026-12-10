"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  hideTelegramBackButton,
  showTelegramBackButton,
} from "@/shared/lib/telegram/webapp";

/** Синхронизирует кнопку «Назад» Telegram с историей мини-приложения. */
export function useTelegramBackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const cleanupRef = useRef<(() => void) | null>(null);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  useEffect(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;

    const segments = pathname.split("/").filter(Boolean);
    if (segments.length <= 1) {
      hideTelegramBackButton();
      return;
    }

    cleanupRef.current = showTelegramBackButton(handleBack);

    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
      hideTelegramBackButton();
    };
  }, [pathname, handleBack]);
}
