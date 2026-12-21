import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { generateSecureToken, hashToken } from "@/lib/security";

export const SESSION_COOKIE_NAME = "corknest_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 Tage

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  avatarUrl: string | null;
  theme: "light" | "dark" | "system";
  isActive: boolean;
  onboarded: boolean;
}

export async function createSession(userId: string): Promise<string> {
  const rawToken = generateSecureToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }

  const { user } = session;
  if (!user.isActive || user.deletedAt !== null) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role === "admin" ? "admin" : "user",
    avatarUrl: user.avatarUrl,
    theme: (user.theme === "light" || user.theme === "dark" ? user.theme : "system"),
    isActive: user.isActive,
    onboarded: user.onboarded,
  };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await prisma.session.deleteMany({ where: { tokenHash } });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Invalidiert alle serverseitigen Sessions eines Benutzers (z. B. bei Passwortänderung).
 */
export async function invalidateAllUserSessions(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } });
}

export async function writeAuditLog(params: {
  actorId?: string | null;
  targetId?: string | null;
  action: string;
  details: string;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId ?? null,
      targetId: params.targetId ?? null,
      action: params.action,
      details: params.details,
    },
  });
}
