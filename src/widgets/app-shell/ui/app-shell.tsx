"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {
  Ban,
  LayoutGrid,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UserRound,
  WifiOff,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/features/auth-telegram/model/auth-context";
import { useTelegramBackButton } from "@/features/auth-telegram/model/use-telegram-back-button";
import { OnboardingScreen } from "@/widgets/onboarding/ui/onboarding-screen";
import { isOnboarded } from "@/entities/user/model/types";
import { BRAND } from "@/shared/config/app";
import { cn } from "@/shared/lib/cn";
import { hapticImpact } from "@/shared/lib/telegram/webapp";
import { Avatar } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { BrandHeader, Logo } from "@/shared/ui/logo";
import { Spinner } from "@/shared/ui/feedback";

function Splash() {
  return (
    <div className="app-bg felt-texture flex min-h-dvh flex-col items-center justify-center px-6">
      <div className="animate-pop flex flex-col items-center">
        <Logo size="lg" className="size-20 rounded-[26px]" />
        <p className="mt-5 text-[19px] font-bold tracking-[-0.02em]">
          {BRAND.shortName}
        </p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-muted">
          {BRAND.tagline}
        </p>
        <Spinner className="mt-7 size-5" />
        <p className="mt-2 text-[12px] text-muted">Загружаем профиль</p>
      </div>
    </div>
  );
}

function CenterScreen({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="app-bg flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo size="lg" className="mb-6 size-16" />
      <div className="mb-4 grid size-12 place-items-center rounded-2xl border border-line bg-white/[0.04]">
        {icon}
      </div>
      <h1 className="text-[22px] font-bold tracking-[-0.03em]">{title}</h1>
      <p className="mt-2 max-w-[320px] text-[13px] leading-relaxed text-muted">
        {description}
      </p>
      {action ? <div className="mt-6 w-full max-w-[280px]">{action}</div> : null}
      <p className="mt-8 text-[10px] uppercase tracking-[0.18em] text-muted/50">
        {BRAND.name}
      </p>
    </div>
  );
}

const NAV_ITEMS = [
  { href: "/", label: "Главная", icon: LayoutGrid },
  { href: "/tournaments", label: "Турниры", icon: Trophy },
  { href: "/profile", label: "Профиль", icon: UserRound },
] as const;

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/**
 * Синхронизация кнопки «Назад» Telegram читает путь запроса, поэтому живёт
 * в отдельном клиентском листе под Suspense. Так оболочка остаётся статичной.
 */
function TelegramBackButtonSync() {
  useTelegramBackButton();
  return null;
}

function NavItems({
  items,
  activeHref,
}: {
  items: NavItem[];
  activeHref: string | null;
}) {
  return (
    <>
      {items.map((item) => {
        const active =
          activeHref !== null &&
          (item.href === "/"
            ? activeHref === "/"
            : activeHref.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => hapticImpact()}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2 transition-colors",
              active ? "text-gold-300" : "text-muted hover:text-cream",
            )}
          >
            <span
              className={cn(
                "absolute -top-1.5 h-0.5 w-6 rounded-full transition-all",
                active ? "bg-gold-400 opacity-100" : "opacity-0",
              )}
            />
            <Icon
              className={cn(
                "size-[21px] transition-transform",
                active && "scale-110",
              )}
              strokeWidth={active ? 2.3 : 1.9}
            />
            <span className="text-[10px] font-semibold tracking-[0.01em]">
              {item.label}
            </span>
          </Link>
        );
      })}
    </>
  );
}

function BottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return <NavItems items={items} activeHref={pathname} />;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { status, me, error, retry } = useAuth();

  if (status === "loading") return <Splash />;

  if (status === "unauthorized") {
    const botUrl = BRAND.botUsername
      ? `https://t.me/${BRAND.botUsername}`
      : null;

    return (
      <CenterScreen
        icon={<WifiOff className="size-5 text-gold-300" />}
        title="Откройте через Telegram"
        description={
          error ??
          "Мини-приложение работает внутри Telegram. Запустите бота федерации и нажмите «Открыть приложение»."
        }
        action={
          <div className="space-y-2.5">
            {botUrl ? (
              <Button
                fullWidth
                size="lg"
                onClick={() => {
                  window.location.href = botUrl;
                }}
              >
                Открыть бота
              </Button>
            ) : null}
            <Button
              variant="secondary"
              fullWidth
              onClick={() => void retry()}
              icon={<RefreshCw className="size-4" />}
            >
              Попробовать снова
            </Button>
          </div>
        }
      />
    );
  }

  if (status === "blocked") {
    return (
      <CenterScreen
        icon={<Ban className="size-5 text-lose" />}
        title="Доступ ограничен"
        description="Администратор федерации заблокировал доступ. Если это ошибка — свяжитесь с организаторами."
        action={
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              window.location.href = BRAND.supportUrl;
            }}
          >
            Связаться с федерацией
          </Button>
        }
      />
    );
  }

  if (status === "error" || !me) {
    return (
      <CenterScreen
        icon={<WifiOff className="size-5 text-lose" />}
        title="Нет связи"
        description={error ?? "Не удалось загрузить профиль. Проверьте соединение."}
        action={
          <Button
            fullWidth
            onClick={() => void retry()}
            icon={<RefreshCw className="size-4" />}
          >
            Повторить
          </Button>
        }
      />
    );
  }

  if (!isOnboarded(me.user)) {
    return <OnboardingScreen />;
  }

  const navItems: NavItem[] = me.isAdmin
    ? [
        ...NAV_ITEMS,
        { href: "/admin", label: "Админ", icon: ShieldCheck },
      ]
    : [...NAV_ITEMS];

  return (
    <div className="app-bg relative min-h-dvh">
      <Suspense fallback={null}>
        <TelegramBackButtonSync />
      </Suspense>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(600px_220px_at_50%_0%,rgba(229,186,112,0.1),transparent_70%)]" />

      <header className="glass sticky top-0 z-40 border-b border-line/60">
        <div className="safe-top mx-auto flex w-full max-w-[520px] items-center justify-between gap-3 px-4 pb-3">
          <Link href="/" onClick={() => hapticImpact()} className="shrink-0">
            <BrandHeader />
          </Link>
          <Link
            href="/profile"
            onClick={() => hapticImpact()}
            className="relative transition-transform active:scale-95"
            aria-label="Профиль"
          >
            <Avatar
              name={me.user.fullName ?? "Участник"}
              photoUrl={me.user.photoUrl}
              size="sm"
            />
            {me.isAdmin ? (
              <span className="absolute -bottom-1 -right-1 grid size-4 place-items-center rounded-full border border-felt-900 bg-gold-400 text-felt-950">
                <ShieldCheck className="size-2.5" />
              </span>
            ) : null}
          </Link>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-[520px] px-4 pb-nav pt-4">
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40">
        <div className="glass border-t border-line/70">
          <div className="safe-bottom mx-auto flex w-full max-w-[520px] items-stretch gap-1 px-2 pt-1.5">
            <Suspense fallback={<NavItems items={navItems} activeHref={null} />}>
              <BottomNav items={navItems} />
            </Suspense>
          </div>
        </div>
      </nav>
    </div>
  );
}
