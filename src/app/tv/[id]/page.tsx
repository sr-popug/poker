import type { Metadata } from "next";
import { Suspense } from "react";

import { TvView } from "@/views/tv/ui/tv-view";

export const metadata: Metadata = {
  title: "Игровой экран",
};

// Экран для телевизора зависит от параметра турнира — рендерим по запросу.
export const instant = false;

function Fallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-[12px] text-muted">
      Загружаем игровой экран…
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Fallback />}>
      <TvView />
    </Suspense>
  );
}
