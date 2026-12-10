const moneyFormatter = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 0,
});

/** 3000 → «3 000 ₽». Ноль показываем как «Бесплатно». */
export function formatMoney(value: number, options?: { freeLabel?: string }) {
  if (!value) return options?.freeLabel ?? "Бесплатно";
  return `${moneyFormatter.format(value)} ₽`;
}

export function formatNumber(value: number) {
  return moneyFormatter.format(value);
}

export function formatPoints(value: number) {
  return `${moneyFormatter.format(value)} очк.`;
}
