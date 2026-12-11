import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ФСП Мурманск — спортивный покер",
    template: "%s · ФСП Мурманск",
  },
  description:
    "Мини-приложение Мурманской федерации спортивного покера: анонсы турниров, регистрация, оплата взноса и статистика игроков.",
  applicationName: "ФСП Мурманск",
  authors: [{ name: "Мурманская федерация спортивного покера" }],
  keywords: [
    "спортивный покер",
    "Мурманск",
    "турниры",
    "федерация покера",
    "Telegram Mini App",
  ],
  openGraph: {
    title: "ФСП Мурманск — спортивный покер",
    description:
      "Анонсы турниров, регистрация и статистика Мурманской федерации спортивного покера.",
    locale: "ru_RU",
    type: "website",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#07110c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className="h-full">
      <body className="min-h-full">
        {/* SDK Telegram нужен до гидратации: без него пустой initData. */}
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
        {children}
      </body>
    </html>
  );
}
