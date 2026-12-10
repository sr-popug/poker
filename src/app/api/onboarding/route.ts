import {
  apiErrorResponse,
  parse,
  readJson,
} from "@/shared/api/server";
import { onboardingSchema } from "@/entities/user/model/schema";
import { completeOnboarding } from "@/entities/user/api/user-repository";
import {
  buildMeResponse,
  getCurrentUser,
} from "@/features/auth-telegram/api/session";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    const body = parse(onboardingSchema, await readJson(request));
    const updated = completeOnboarding(user.id, {
      fullName: body.fullName,
      birthDate: body.birthDate,
      phone: body.phone,
      consent: body.consent,
    });
    return Response.json(buildMeResponse(updated));
  } catch (error) {
    return apiErrorResponse(error);
  }
}
