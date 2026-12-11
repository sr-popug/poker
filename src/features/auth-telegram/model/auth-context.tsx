"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ApiError, apiGet, apiPost, getErrorMessage } from "@/shared/api/client";
import {
  getInitData,
  initTelegramApp,
  isTelegramEnvironment,
} from "@/shared/lib/telegram/webapp";
import type { MeResponse } from "@/entities/user/model/types";

type AuthStatus = "loading" | "ready" | "unauthorized" | "blocked" | "error";

interface AuthContextValue {
  status: AuthStatus;
  me: MeResponse | null;
  error: string | null;
  refresh: () => Promise<void>;
  applyMe: (me: MeResponse) => void;
  retry: () => Promise<void>;
  isTelegram: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * В вебвью Telegram SDK подгружается отдельным скриптом:
 * даём ему короткое время, чтобы не уйти на /api/auth с пустым initData.
 */
function waitForInitData(timeoutMs = 1500): Promise<string> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const check = () => {
      const initData = getInitData();
      if (initData || Date.now() - startedAt >= timeoutMs) {
        resolve(initData);
        return;
      }
      window.setTimeout(check, 100);
    };
    check();
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [me, setMe] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bootstrapped = useRef(false);

  const applyMe = useCallback((value: MeResponse) => {
    setMe(value);
    setStatus("ready");
    setError(null);
  }, []);

  const loadMe = useCallback(async () => {
    const response = await apiGet<MeResponse>("/api/me");
    applyMe(response);
  }, [applyMe]);

  const bootstrap = useCallback(async () => {
    setStatus("loading");
    setError(null);

    try {
      await loadMe();
      return;
    } catch (initialError) {
      if (initialError instanceof ApiError && initialError.status === 403) {
        setStatus("blocked");
        return;
      }
      if (!(initialError instanceof ApiError && initialError.status === 401)) {
        setError(getErrorMessage(initialError));
        setStatus("error");
        return;
      }
    }

    try {
      const initData = await waitForInitData();
      const response = await apiPost<MeResponse>("/api/auth", { initData });
      applyMe(response);
    } catch (authError) {
      if (authError instanceof ApiError && authError.status === 403) {
        setStatus("blocked");
        return;
      }
      if (authError instanceof ApiError && authError.status === 401) {
        setStatus("unauthorized");
        setError(
          isTelegramEnvironment()
            ? getErrorMessage(authError)
            : "Откройте мини-приложение через Telegram-бота федерации.",
        );
        return;
      }
      setError(getErrorMessage(authError));
      setStatus("error");
    }
  }, [applyMe, loadMe]);

  const refresh = useCallback(async () => {
    try {
      await loadMe();
    } catch (refreshError) {
      if (refreshError instanceof ApiError && refreshError.status === 403) {
        setStatus("blocked");
        return;
      }
      if (refreshError instanceof ApiError && refreshError.status === 401) {
        setStatus("unauthorized");
      }
    }
  }, [loadMe]);

  useEffect(() => {
    initTelegramApp();
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    void bootstrap();
  }, [bootstrap]);

  const value = useMemo(
    () => ({
      status,
      me,
      error,
      refresh,
      applyMe,
      retry: bootstrap,
      isTelegram: isTelegramEnvironment(),
    }),
    [status, me, error, refresh, applyMe, bootstrap],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth должен использоваться внутри AuthProvider");
  }
  return context;
}
