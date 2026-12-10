const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

/** Экранирование пользовательских строк для Telegram HTML parse_mode. */
export function escapeHtml(value: string) {
  return value.replace(/[&<>"]/g, (char) => ESCAPE_MAP[char] ?? char);
}
