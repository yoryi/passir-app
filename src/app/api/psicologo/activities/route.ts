import { NextResponse } from "next/server";
import { ActivityStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function GET(request: Request) {
  const user = await requireUser(["PSICOLOGO"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const institutionId = searchParams.get("institutionId") || undefined;
  const vereda = searchParams.get("vereda") || undefined;

  const activities = await prisma.activity.findMany({
    where: {
      psychologistId: user.id,
      scheduledAt: {
        gte: from ? new Date(from) : undefined,
        lte: to ? new Date(to) : undefined,
      },
      beneficiary: {
        institutionId,
        vereda,
      },
    },
    include: { beneficiary: true },
    orderBy: { scheduledAt: "asc" },
  });
  return NextResponse.json(activities);
}

export async function POST() {
  const user = await requireUser(["PSICOLOGO"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  return NextResponse.json({ error: "Las actividades las programa el administrador" }, { status: 403 });
}

export async function PATCH(request: Request) {
  const user = await requireUser(["PSICOLOGO"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const body = await request.json();
  const current = await prisma.activity.findUnique({ where: { id: String(body.id) } });
  if (!current || current.psychologistId !== user.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }
  const activity = await prisma.activity.update({
    where: { id: current.id },
    data: {
      status: body.status as ActivityStatus,
      observations: body.observations ?? current.observations,
    },
  });
  await audit({ userId: user.id, action: "UPDATE", entity: "Activity", entityId: activity.id, before: current, after: activity });
  return NextResponse.json(activity);
}
