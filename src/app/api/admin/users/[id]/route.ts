import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, invalidateAllUserSessions, writeAuditLog } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";
import { adminUserUpdateSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrfErr = verifyCsrfOrigin(request);
  if (csrfErr) return csrfErr;

  const admin = await getSessionUser();
  if (!admin) {
    return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Nur für Admins zugänglich." }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = (await request.json()) as unknown;
    const parsed = adminUserUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ungültige Eingaben." },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.deletedAt !== null) {
      return NextResponse.json({ error: "Benutzer nicht gefunden." }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (parsed.data.role && parsed.data.role !== target.role) {
      await writeAuditLog({
        actorId: admin.id,
        targetId: target.id,
        action: "ROLE_CHANGED",
        details: `Rolle von ${target.email} geändert: ${target.role} → ${parsed.data.role}`,
      });
    }

    if (parsed.data.isActive !== undefined && parsed.data.isActive !== target.isActive) {
      if (!parsed.data.isActive) {
        await invalidateAllUserSessions(target.id);
      }
      await writeAuditLog({
        actorId: admin.id,
        targetId: target.id,
        action: parsed.data.isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
        details: `Benutzer ${target.email} wurde ${parsed.data.isActive ? "reaktiviert" : "deaktiviert"}.`,
      });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Admin user update error:", err);
    return NextResponse.json({ error: "Aktualisierung fehlgeschlagen." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrfErr = verifyCsrfOrigin(request);
  if (csrfErr) return csrfErr;

  const admin = await getSessionUser();
  if (!admin) {
    return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  }
  if (admin.role !== "admin") {
    return NextResponse.json({ error: "Nur für Admins zugänglich." }, { status: 403 });
  }

  const { id } = await context.params;
  if (id === admin.id) {
    return NextResponse.json(
      { error: "Du kannst deinen eigenen Admin-Account nicht löschen." },
      { status: 400 }
    );
  }

  try {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.deletedAt !== null) {
      return NextResponse.json({ error: "Benutzer nicht gefunden." }, { status: 404 });
    }

    // Soft-Delete + Sessions invalidieren
    await prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });
    await invalidateAllUserSessions(id);

    await writeAuditLog({
      actorId: admin.id,
      targetId: target.id,
      action: "USER_DELETED",
      details: `Benutzer ${target.email} wurde soft-gelöscht.`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Admin soft-delete error:", err);
    return NextResponse.json({ error: "Löschen fehlgeschlagen." }, { status: 500 });
  }
}
