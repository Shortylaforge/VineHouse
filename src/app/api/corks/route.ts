import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser, writeAuditLog } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";
import { corkItemCreateSchema } from "@/lib/validators";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Bitte zuerst anmelden." }, { status: 401 });
  }

  // Admins sehen alle Korken, reguläre Nutzer ihre eigenen
  const where = user.role === "admin" ? {} : { userId: user.id };
  const items = await prisma.corkItem.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  return NextResponse.json({ items, totalCount });
}

export async function POST(request: Request) {
  const csrfErr = verifyCsrfOrigin(request);
  if (csrfErr) return csrfErr;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Bitte zuerst anmelden." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as unknown;
    const parsed = corkItemCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Ungültige Eingaben." },
        { status: 400 }
      );
    }

    const item = await prisma.corkItem.create({
      data: {
        userId: user.id,
        winery: parsed.data.winery,
        vintage: parsed.data.vintage ?? null,
        quantity: parsed.data.quantity,
        variant: parsed.data.variant,
        notes: parsed.data.notes ?? null,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    await writeAuditLog({
      actorId: user.id,
      targetId: user.id,
      action: "CORK_ADDED",
      details: `${item.quantity}x Korken (${item.winery}) hinzugefügt.`,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error("Create cork error:", err);
    return NextResponse.json({ error: "Korken konnte nicht gespeichert werden." }, { status: 500 });
  }
}
