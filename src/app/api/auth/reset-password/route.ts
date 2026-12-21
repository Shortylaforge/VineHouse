import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { invalidateAllUserSessions, writeAuditLog } from "@/lib/auth";
import { hashToken, verifyCsrfOrigin } from "@/lib/security";
import { resetPasswordSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const csrfErr = verifyCsrfOrigin(request);
  if (csrfErr) return csrfErr;

  try {
    const body = (await request.json()) as unknown;
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ungültige Eingaben." },
        { status: 400 }
      );
    }

    const tokenHash = hashToken(parsed.data.token);
    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (
      !resetRecord ||
      resetRecord.usedAt !== null ||
      resetRecord.expiresAt < new Date()
    ) {
      return NextResponse.json(
        { error: "Der Reset-Link ist ungültig oder abgelaufen." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
    ]);

    // Alle bestehenden Sessions invalidieren
    await invalidateAllUserSessions(resetRecord.userId);
    await writeAuditLog({
      actorId: resetRecord.userId,
      targetId: resetRecord.userId,
      action: "PASSWORD_CHANGED",
      details: "Passwort über Einmal-Reset-Token zurückgesetzt.",
    });

    return NextResponse.json({ message: "Passwort erfolgreich geändert." });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "Passwort-Reset fehlgeschlagen." },
      { status: 500 }
    );
  }
}
