import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import { findUserById, getUserRegistrations, getUserResults, getUserStats } from "@/entities/user/api/user-repository";
import type { MeResponse, User } from "@/entities/user/model/types";
import { HttpError } from "@/shared/api/server";

export const SESSION_COOKIE = "fsp_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

interface SessionPayload {
  uid: string;
  exp: number;
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV !== "production") {
    return "fsp-murmansk-dev-session-secret";
  }
  throw new HttpError(500, "Не настроен SESSION_SECRET");
}

function sign(value: string) {
  return createHmac("sha256", getSessionSecret()).update(value).digest("base64url");
}

export function createSessionToken(userId: string) {
  const payload: SessionPayload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expected = sign(encoded);
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(signature);
  if (
    expectedBuffer.length !== actualBuffer.length ||
    !timingSafeEqual(expectedBuffer, actualBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;
    if (!payload.uid || payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string) {
  const cookieStore = await cookies();
  const secure = process.env.NODE_ENV === "production";
  cookieStore.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    // Mini App может открываться в iframe (Telegram Web/Desktop):
    // SameSite=None нужен, чтобы cookie отправлялась и там.
    sameSite: secure ? "none" : "lax",
    secure,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  return findUserById(payload.uid);
}

/** Пользователь для API: 401 без сессии, 403 для заблокированных. */
export async function getCurrentUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) {
    throw new HttpError(401, "Требуется авторизация через Telegram", "unauthorized");
  }
  if (user.status === "blocked") {
    throw new HttpError(403, "Доступ к приложению ограничен администратором", "blocked");
  }
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }
  return user;
}

export async function getOptionalUser(): Promise<User | null> {
  const user = await getSessionUser();
  if (!user || user.status === "blocked") return null;
  return user;
}

export function buildMeResponse(user: User): MeResponse {
  return {
    user,
    stats: getUserStats(user.id),
    recentResults: getUserResults(user.id, 4),
    upcomingRegistrations: getUserRegistrations(user.id, 4),
    isAdmin: user.role === "admin",
  };
}
