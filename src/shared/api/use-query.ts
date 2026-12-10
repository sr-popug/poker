"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { apiGet, getErrorMessage } from "./client";

interface QueryState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => Promise<void>;
  setData: (value: T) => void;
}

/** Минималистичный клиентский хук запроса без внешних зависимостей. */
export function useApiQuery<T>(path: string | null): QueryState<T> {
  const [data, setDataState] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const mounted = useRef(true);
  const dataRef = useRef<T | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const setData = useCallback((value: T) => {
    dataRef.current = value;
    setDataState(value);
  }, []);

  const reload = useCallback(async () => {
    if (!path) {
      setLoading(false);
      return;
    }
    // Фоновое обновление не должно прятать уже показанный экран под скелетон.
    const isInitialLoad = dataRef.current === null;
    if (isInitialLoad) setLoading(true);
    setError(null);
    try {
      const result = await apiGet<T>(path);
      if (mounted.current) setData(result);
    } catch (queryError) {
      if (mounted.current) setError(getErrorMessage(queryError));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [path, setData]);

  useEffect(() => {
    // Первичная загрузка данных — намеренная синхронизация с внешним API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  return { data, error, loading, reload, setData };
}
