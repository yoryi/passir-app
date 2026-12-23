import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function GET() {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const [activities, psychologists, institutions, beneficiaries] = await Promise.all([
    prisma.activity.findMany({
      include: {
        beneficiary: { select: { id: true, fullName: true } },
        psychologist: { select: { id: true, fullName: true } },
      },
      orderBy: { scheduledAt: "desc" },
    }),
    prisma.user.findMany({
      where: { role: "PSICOLOGO", active: true },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true },
    }),
    prisma.institution.findMany({
      where: { status: "ACTIVO" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, municipality: true },
    }),
    prisma.beneficiary.findMany({
      where: { status: "ACTIVO", institution: { status: "ACTIVO" } },
      orderBy: { fullName: "asc" },
      select: { id: true, fullName: true, institutionId: true, institution: { select: { name: true } } },
    }),
  ]);

  return NextResponse.json({
    activities,
    psychologists,
    institutions,
    beneficiaries: beneficiaries.map((item) => ({
      id: item.id,
      fullName: item.fullName,
      institutionId: item.institutionId,
      institutionName: item.institution.name,
    })),
  });
}

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();
  const beneficiaryId = String(body.beneficiaryId || "");
  const psychologistId = String(body.psychologistId || "");
  const scheduledAt = new Date(body.scheduledAt);
  const type = String(body.type || "Seguimiento").trim();
  const description = String(body.description || "").trim();

  if (!beneficiaryId || !psychologistId || Number.isNaN(scheduledAt.getTime()) || !type) {
    return NextResponse.json({ error: "Completa beneficiario, psicólogo, fecha y tipo" }, { status: 400 });
  }

  const [beneficiary, psychologist] = await Promise.all([
    prisma.beneficiary.findUnique({ where: { id: beneficiaryId } }),
    prisma.user.findFirst({ where: { id: psychologistId, role: "PSICOLOGO", active: true } }),
  ]);
  if (!beneficiary) return NextResponse.json({ error: "Beneficiario no encontrado" }, { status: 404 });
  if (!psychologist) return NextResponse.json({ error: "Psicólogo no encontrado" }, { status: 404 });

  const activity = await prisma.activity.create({
    data: {
      beneficiaryId,
      psychologistId,
      scheduledAt,
      type,
      description,
      observations: body.observations ? String(body.observations) : null,
      status: "PROGRAMADA",
    },
    include: {
      beneficiary: { select: { id: true, fullName: true } },
      psychologist: { select: { id: true, fullName: true } },
    },
  });
  await audit({ userId: user.id, action: "CREATE", entity: "Activity", entityId: activity.id, after: activity });
  return NextResponse.json(activity);
}
