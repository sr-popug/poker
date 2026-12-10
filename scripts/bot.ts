import { bot } from "@/server/bot";
import { getAppUrl } from "@/server/payments/provider";

async function main() {
  const instance = bot();
  if (!instance) {
    console.error(
      "[bot] TELEGRAM_BOT_TOKEN не задан. Добавьте токен в .env или .env.local.",
    );
    process.exit(1);
  }

  await instance.api
    .setMyCommands([
      { command: "start", description: "Регистрация и главное меню" },
      { command: "app", description: "Открыть мини-приложение" },
      { command: "tournaments", description: "Ближайшие турниры" },
      { command: "help", description: "Помощь" },
    ])
    .catch((error) => {
      console.warn("[bot] не удалось обновить команды", error);
    });

  const useWebhook = process.argv.includes("--webhook");
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

  if (useWebhook) {
    const url = `${getAppUrl()}/api/telegram/webhook`;
    await instance.api.setWebhook(url, {
      ...(secret ? { secret_token: secret } : {}),
      drop_pending_updates: false,
      allowed_updates: ["message", "callback_query"],
    });
    console.log(`[bot] Вебхук установлен: ${url}`);
    console.log("[bot] Процесс можно завершить — обновления обрабатывает Next.js.");
    return;
  }

  await instance.api
    .deleteWebhook({ drop_pending_updates: false })
    .catch((error) => {
      console.warn("[bot] не удалось удалить вебхук", error);
    });

  console.log("[bot] Запущен режим long polling. Ctrl+C для остановки.");

  const stop = () => {
    console.log("\n[bot] Останавливаемся…");
    instance.stop();
  };

  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);

  await instance.start({
    allowed_updates: ["message", "callback_query"],
    onStart: (info) => {
      console.log(`[bot] Подключён как @${info.username}`);
    },
  });
}

void main().catch((error) => {
  console.error("[bot] fatal", error);
  process.exit(1);
});
