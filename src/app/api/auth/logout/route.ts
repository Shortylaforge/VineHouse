import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

export async function POST(request: Request) {
  const csrfErr = verifyCsrfOrigin(request);
  if (csrfErr) return csrfErr;

  await destroySession();
  return NextResponse.json({ ok: true });
}
