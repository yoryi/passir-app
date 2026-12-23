import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await requireUser(["PSICOLOGO"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const institutionsAll = await prisma.institution.findMany({
    where: { status: "ACTIVO" },
    select: { id: true },
  });
  const institutionIds = institutionsAll.map((item) => item.id);

  const category = searchParams.get("category") || undefined;
  const institutionId = searchParams.get("institutionId") || undefined;
  const municipality = searchParams.get("municipality") || undefined;
  const vereda = searchParams.get("vereda") || undefined;
  const classification = searchParams.get("classification") || undefined;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const beneficiaries = await prisma.beneficiary.findMany({
    where: {
      institutionId: { in: institutionId ? [institutionId] : institutionIds },
      category: category as never,
      municipality: municipality || undefined,
      vereda: vereda || undefined,
    },
    include: {
      institution: true,
      evaluations: {
        where: {
          status: "SYNCED",
          submittedAt: {
            gte: from ? new Date(from) : undefined,
            lte: to ? new Date(to) : undefined,
          },
        },
        orderBy: { submittedAt: "desc" },
        take: 1,
      },
    },
    orderBy: { fullName: "asc" },
  });

  const mapped = beneficiaries.map((item) => ({
    id: item.id,
    fullName: item.fullName,
    age: item.age,
    category: item.category,
    municipality: item.municipality,
    vereda: item.vereda,
    institutionName: item.institution.name,
    classification: item.evaluations[0]?.classification ?? null,
    evaluatedAt: item.evaluations[0]?.submittedAt ?? null,
    score: item.evaluations[0]?.totalScore ?? null,
  }));

  const summary = {
    total: mapped.length,
    evaluated: mapped.filter((item) => item.classification).length,
    pending: mapped.filter((item) => !item.classification).length,
    classifications: {
      EN_RIESGO: mapped.filter((item) => item.classification === "EN_RIESGO").length,
      EN_PROCESO: mapped.filter((item) => item.classification === "EN_PROCESO").length,
      EN_MEJORIA: mapped.filter((item) => item.classification === "EN_MEJORIA").length,
    },
    byCategory: (["NINO", "MADRE_CABEZA", "ADULTO_MAYOR"] as const).map((itemCategory) => {
      const group = mapped.filter((item) => item.category === itemCategory);
      return {
        category: itemCategory,
        total: group.length,
        pending: group.filter((item) => !item.classification).length,
        EN_RIESGO: group.filter((item) => item.classification === "EN_RIESGO").length,
        EN_PROCESO: group.filter((item) => item.classification === "EN_PROCESO").length,
        EN_MEJORIA: group.filter((item) => item.classification === "EN_MEJORIA").length,
      };
    }),
  };

  const rows = mapped.filter((item) => {
    if (!classification) return true;
    if (classification === "SIN_EVALUACION") return !item.classification;
    return item.classification === classification;
  });

  const institutions = await prisma.institution.findMany({
    where: { id: { in: institutionIds } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return NextResponse.json({ rows, institutions, summary });
}
