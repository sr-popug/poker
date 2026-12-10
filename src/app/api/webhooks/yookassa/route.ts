import {
  handleProviderPaymentCanceled,
  handleProviderPaymentSucceeded,
} from "@/server/services/registration-service";

interface YooKassaNotification {
  event?: string;
  object?: {
    id?: string;
    status?: string;
  };
}

/**
 * Webhook ЮKassa. Настройте URL в личном кабинете:
 * POST https://<домен>/api/webhooks/yookassa
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as YooKassaNotification;
    const providerPaymentId = body.object?.id;

    if (!providerPaymentId) {
      return Response.json({ ok: false }, { status: 400 });
    }

    if (body.event === "payment.succeeded") {
      await handleProviderPaymentSucceeded(providerPaymentId);
    } else if (body.event === "payment.canceled") {
      await handleProviderPaymentCanceled(providerPaymentId);
    }

    return Response.json({ ok: true });
  } catch (error) {
    console.error("[yookassa] webhook error", error);
    return Response.json({ ok: false }, { status: 200 });
  }
}
