import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateSecureToken, hashToken, verifyCsrfOrigin } from "@/lib/security";
import { forgotPasswordSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const csrfErr = verifyCsrfOrigin(request);
  if (csrfErr) return csrfErr;

  try {
    const body = (await request.json()) as unknown;
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ungültige E-Mail." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    let devResetUrl: string | undefined;

    if (user && user.isActive && user.deletedAt === null) {
      const rawToken = generateSecureToken(32);
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 Stunde

      await prisma.passwordResetToken.create({
        data: {
          tokenHash,
          userId: user.id,
          expiresAt,
        },
      });

      const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;
      console.info(`[CorkNest Dev E-Mail] Passwort-Reset für ${email}: ${resetUrl}`);
      if (process.env.NODE_ENV !== "production") {
        devResetUrl = resetUrl;
      }
    }

    // Immer generische Antwort zurückgeben (keine User-Enumeration)
    return NextResponse.json({
      message:
        "Falls ein Konto mit dieser E-Mail existiert, wurde ein Reset-Link erstellt.",
      devResetUrl,
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json(
      { error: "Anfrage konnte nicht verarbeitet werden." },
      { status: 500 }
    );
  }
}
