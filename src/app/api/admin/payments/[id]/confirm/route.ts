import { apiErrorResponse } from "@/shared/api/server";
import { requireAdmin } from "@/features/auth-telegram/api/session";
import { confirmPayment } from "@/server/services/registration-service";

/** Подтверждение оплаты организатором (QR-перевод, наличные и т.п.). */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const payment = await confirmPayment(id);
    return Response.json({ payment });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
