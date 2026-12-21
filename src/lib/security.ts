import crypto from "crypto";
import { NextResponse } from "next/server";

/**
 * Hasht ein Token mit SHA-256 (für Session-Tokens und Einmal-Reset-Tokens).
 */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Erzeugt ein kryptografisch sicheres Zufallstoken.
 */
export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

/**
 * CSRF-Schutz: Prüft Origin-Header bei mutierenden Requests gegen den Host.
 */
export function verifyCsrfOrigin(request: Request): NextResponse | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return null;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    // Curl/Server-to-Server ohne Origin zulassen; Browser senden bei POST/PATCH/DELETE immer Origin.
    return null;
  }

  const host = request.headers.get("host");
  try {
    const originHost = new URL(origin).host;
    if (host && originHost !== host) {
      return NextResponse.json(
        { error: "CSRF-Prüfung fehlgeschlagen (ungültiger Origin)." },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Ungültiger Origin-Header." }, { status: 403 });
  }
  return null;
}

/**
 * Einfaches In-Memory Rate-Limiting für Login-Versuche.
 * In Produktion mit mehreren Instanzen sollte Redis verwendet werden.
 */
interface RateEntry {
  count: number;
  resetAt: number;
}

const loginAttempts = new Map<string, RateEntry>();
const WINDOW_MS = 15 * 60 * 1000; // 15 Minuten
const MAX_ATTEMPTS = 10;

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);

  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function resetLoginRateLimit(key: string): void {
  loginAttempts.delete(key);
}
