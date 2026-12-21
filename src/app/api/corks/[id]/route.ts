import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, writeAuditLog } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";
import { corkItemUpdateSchema } from "@/lib/validators";

/**
 * Nur Administratoren dürfen bestehende Korken-Einträge verändern oder löschen.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrfErr = verifyCsrfOrigin(request);
  if (csrfErr) return csrfErr;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Nur Admins dürfen Einträge verändern." },
      { status: 403 }
    );
  }

  const { id } = await context.params;

  try {
    const body = (await request.json()) as unknown;
    const parsed = corkItemUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ungültige Eingaben." },
        { status: 400 }
      );
    }

    const updated = await prisma.corkItem.update({
      where: { id },
      data: {
        ...(parsed.data.winery !== undefined ? { winery: parsed.data.winery } : {}),
        ...(parsed.data.vintage !== undefined ? { vintage: parsed.data.vintage } : {}),
        ...(parsed.data.quantity !== undefined ? { quantity: parsed.data.quantity } : {}),
        ...(parsed.data.variant !== undefined ? { variant: parsed.data.variant } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    await writeAuditLog({
      actorId: user.id,
      targetId: updated.userId,
      action: "CORK_UPDATED",
      details: `Admin hat Korken-Eintrag aktualisiert: ${updated.winery} (${updated.quantity}x).`,
    });

    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error("Update cork error:", err);
    return NextResponse.json({ error: "Eintrag konnte nicht aktualisiert werden." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrfErr = verifyCsrfOrigin(request);
  if (csrfErr) return csrfErr;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Nicht angemeldet." }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Nur Admins dürfen Einträge löschen." },
      { status: 403 }
    );
  }

  const { id } = await context.params;

  try {
    const existing = await prisma.corkItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Eintrag nicht gefunden." }, { status: 404 });
    }

    await prisma.corkItem.delete({ where: { id } });
    await writeAuditLog({
      actorId: user.id,
      targetId: existing.userId,
      action: "CORK_DELETED",
      details: `Admin hat Korken-Eintrag gelöscht: ${existing.winery} (${existing.quantity}x).`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete cork error:", err);
    return NextResponse.json({ error: "Eintrag konnte nicht gelöscht werden." }, { status: 500 });
  }
}
