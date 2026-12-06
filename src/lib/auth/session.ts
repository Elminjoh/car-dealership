import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession, type SessionKind } from "./token";

export async function startSession(kind: SessionKind, userId: string, sessionVersion: number): Promise<void> {
  const token = await signSession(kind, { sub: userId, sv: sessionVersion });
  const jar = await cookies();
  jar.set(SESSION_COOKIE[kind], token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE[kind],
  });
}

export async function readSession(kind: SessionKind) {
  const jar = await cookies();
  return verifySession(kind, jar.get(SESSION_COOKIE[kind])?.value);
}

export async function endSession(kind: SessionKind): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE[kind]);
}
