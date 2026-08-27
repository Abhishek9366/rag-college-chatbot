import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { appConfig } from "@/lib/config";
import { UserRole, UserSession } from "@/types";

const AUTH_COOKIE_NAME = "campusai_session";

/**
 * Sign JWT session token
 */
export function signAuthToken(user: UserSession): string {
  return jwt.sign(user, appConfig.auth.secret, { expiresIn: "7d" });
}

/**
 * Verify JWT session token
 */
export function verifyAuthToken(token: string): UserSession | null {
  try {
    return jwt.verify(token, appConfig.auth.secret) as UserSession;
  } catch {
    return null;
  }
}

/**
 * Get current server session from cookies
 */
export async function getServerSession(): Promise<UserSession | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

/**
 * Enforce role check on API routes
 */
export async function requireRole(allowedRoles: UserRole[]): Promise<UserSession> {
  const session = await getServerSession();
  if (!session) {
    throw new Error("UNAUTHORIZED: Authentication required.");
  }
  if (!allowedRoles.includes(session.role)) {
    throw new Error("FORBIDDEN: You do not have permission to access this resource.");
  }
  return session;
}

export { AUTH_COOKIE_NAME };
