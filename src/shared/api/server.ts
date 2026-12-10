import "server-only";

import { ZodError, type ZodType } from "zod";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function apiErrorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json(
      { error: error.message, code: error.code },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    return Response.json(
      {
        error: error.issues[0]?.message ?? "Проверьте введённые данные",
        code: "validation_error",
      },
      { status: 422 },
    );
  }

  console.error("[api] unhandled error", error);
  return Response.json(
    { error: "Что-то пошло не так. Попробуйте ещё раз." },
    { status: 500 },
  );
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "Некорректный запрос");
  }
}

export function parse<T>(schema: ZodType<T>, value: unknown): T {
  return schema.parse(value);
}

export function requireString(value: unknown, message = "Не указан идентификатор") {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpError(400, message);
  }
  return value;
}
