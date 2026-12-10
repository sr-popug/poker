/**
 * Тонкая типизированная обёртка над Telegram WebApp SDK.
 * Работает только в браузере; вне Telegram все вызовы безопасно игнорируются.
 */

interface TelegramBackButton {
  isVisible: boolean;
  show: () => void;
  hide: () => void;
  onClick: (handler: () => void) => void;
  offClick: (handler: () => void) => void;
}

interface TelegramHapticFeedback {
  impactOccurred: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
  notificationOccurred: (type: "error" | "success" | "warning") => void;
  selectionChanged: () => void;
}

interface TelegramWebApp {
  initData: string;
  initDataUnsafe: {
    start_param?: string;
    user?: {
      id: number;
      first_name?: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
    };
  };
  colorScheme: "light" | "dark";
  themeParams: Record<string, string>;
  isExpanded: boolean;
  viewportStableHeight: number;
  BackButton: TelegramBackButton;
  HapticFeedback: TelegramHapticFeedback;
  ready: () => void;
  expand: () => void;
  close: () => void;
  openLink: (url: string, options?: { try_instant_view?: boolean }) => void;
  openTelegramLink: (url: string) => void;
  requestContact?: (callback?: (shared: boolean) => void) => void;
  onEvent?: (
    eventType: string,
    eventHandler: (payload: { status?: string }) => void,
  ) => void;
  offEvent?: (
    eventType: string,
    eventHandler: (payload: { status?: string }) => void,
  ) => void;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  disableVerticalSwipes?: () => void;
  enableClosingConfirmation?: () => void;
  isVersionAtLeast?: (version: string) => boolean;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export function getWebApp(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  return window.Telegram?.WebApp ?? null;
}

export function isTelegramEnvironment() {
  return Boolean(getWebApp()?.initData);
}

export function getInitData() {
  return getWebApp()?.initData ?? "";
}

export function getStartParam() {
  return getWebApp()?.initDataUnsafe?.start_param ?? null;
}

let initialized = false;

/** Вызывается один раз при старте мини-приложения. */
export function initTelegramApp() {
  const webApp = getWebApp();
  if (!webApp || initialized) return;
  initialized = true;

  try {
    webApp.ready();
    webApp.expand();
    webApp.setHeaderColor("#07110c");
    webApp.setBackgroundColor("#07110c");
    webApp.setBottomBarColor?.("#07110c");
    webApp.disableVerticalSwipes?.();
  } catch {
    // Старые версии клиента могут не поддерживать часть методов.
  }
}

export function hapticImpact(style: "light" | "medium" | "heavy" = "light") {
  try {
    getWebApp()?.HapticFeedback.impactOccurred(style);
  } catch {
    /* noop */
  }
}

export function hapticNotification(type: "success" | "error" | "warning") {
  try {
    getWebApp()?.HapticFeedback.notificationOccurred(type);
  } catch {
    /* noop */
  }
}

export function openExternalLink(url: string) {
  const webApp = getWebApp();
  if (webApp) {
    webApp.openLink(url);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function openTelegramLink(url: string) {
  const webApp = getWebApp();
  if (webApp) {
    webApp.openTelegramLink(url);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function showTelegramBackButton(handler: () => void) {
  const backButton = getWebApp()?.BackButton;
  if (!backButton) return () => undefined;
  backButton.show();
  backButton.onClick(handler);
  return () => {
    backButton.offClick(handler);
    backButton.hide();
  };
}

export function hideTelegramBackButton() {
  getWebApp()?.BackButton.hide();
}

export type ContactRequestResult = "sent" | "cancelled" | "unavailable";

/**
 * Просит Telegram поделиться номером телефона с ботом.
 * Сам номер в мини-приложение не передаётся: бот получает контакт
 * сообщением и сохраняет его в профиль пользователя.
 */
export function requestTelegramContact(): Promise<ContactRequestResult> {
  return new Promise((resolve) => {
    const webApp = getWebApp();
    if (!webApp?.requestContact) {
      resolve("unavailable");
      return;
    }

    let settled = false;

    function finish(result: ContactRequestResult) {
      if (settled) return;
      settled = true;
      webApp?.offEvent?.("contactRequested", handler);
      resolve(result);
    }

    function handler(payload: { status?: string }) {
      finish(payload.status === "sent" ? "sent" : "cancelled");
    }

    try {
      webApp.onEvent?.("contactRequested", handler);
      webApp.requestContact((shared) => finish(shared ? "sent" : "cancelled"));
    } catch {
      finish("cancelled");
    }
  });
}
