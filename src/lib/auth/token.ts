import { jwtVerify, SignJWT } from "jose";

// Session tokens. Customers and staff get different cookies AND different
// JWT audiences, so a customer token is rejected anywhere staff auth is checked.

export type SessionKind = "customer" | "staff";
export type SessionClaims = { sub: string; sv: number };

export const SESSION_COOKIE: Record<SessionKind, string> = {
  customer: "dealer_customer",
  staff: "dealer_staff",
};

/** Customers stay signed in for 30 days; staff for 12 hours (a working day). */
export const SESSION_MAX_AGE: Record<SessionKind, number> = {
  customer: 60 * 60 * 24 * 30,
  staff: 60 * 60 * 12,
};

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters");
  return new TextEncoder().encode(s);
}

export async function signSession(kind: SessionKind, claims: SessionClaims): Promise<string> {
  return new SignJWT({ sv: claims.sv })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setAudience(kind)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE[kind]}s`)
    .sign(secret());
}

export async function verifySession(kind: SessionKind, token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: kind, algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.sv !== "number") return null;
    return { sub: payload.sub, sv: payload.sv };
  } catch {
    return null;
  }
}
