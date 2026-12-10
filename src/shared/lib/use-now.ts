"use client";

import { useEffect, useState } from "react";

/** Текущее время, обновляемое по таймеру. На сервере всегда null. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // На сервере времени нет: заполняем его только после гидратации.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return now;
}
