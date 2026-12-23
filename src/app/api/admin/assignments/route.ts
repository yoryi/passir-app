import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const body = await request.json();
  const userId = String(body.userId || "");
  const institutionId = String(body.institutionId || "");
  if (!userId || !institutionId) {
    return NextResponse.json({ error: "Usuario e institución son obligatorios" }, { status: 400 });
  }

  const assignment = await prisma.territoryAssignment.upsert({
    where: { userId_institutionId: { userId, institutionId } },
    update: {},
    create: { userId, institutionId },
  });
  await audit({ userId: user.id, action: "ASSIGN", entity: "TerritoryAssignment", entityId: assignment.id, after: assignment });
  return NextResponse.json(assignment);
}

export async function DELETE(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const body = await request.json();
  await prisma.territoryAssignment.deleteMany({
    where: { userId: String(body.userId), institutionId: String(body.institutionId) },
  });
  await audit({
    userId: user.id,
    action: "UNASSIGN",
    entity: "TerritoryAssignment",
    after: body,
  });
  return NextResponse.json({ ok: true });
}
