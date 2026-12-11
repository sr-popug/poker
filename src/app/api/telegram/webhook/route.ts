import { bot } from "@/server/bot";

/**
 * Webhook Telegram Bot API.
 * Установите вебхук: npm run bot:start -- --webhook
 */
export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret) {
    const header = request.headers.get(
      "x-telegram-bot-api-secret-token",
    );
    if (header !== secret) {
      return Response.json({ ok: false }, { status: 401 });
    }
  }

  const instance = bot();
  if (!instance) {
    return Response.json(
      { ok: false, error: "TELEGRAM_BOT_TOKEN is not configured" },
      { status: 503 },
    );
  }

  try {
    const update = await request.json();
    // В режиме вебхука grammY не инициализируется сам: нужен botInfo из getMe.
    await instance.init();
    await instance.handleUpdate(update);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("[telegram] webhook error", error);
    return Response.json({ ok: false }, { status: 200 });
  }
}
