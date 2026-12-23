import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

const CATEGORIES = ["NINO", "MADRE_CABEZA", "ADULTO_MAYOR"] as const;
const CLASSIFICATIONS = ["EN_RIESGO", "EN_PROCESO", "EN_MEJORIA"] as const;

export async function GET() {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const [
    institutions,
    beneficiaryCount,
    surveyedRows,
    beneficiaries,
    evaluations,
    users,
    audits,
    byMunicipality,
    byInstitution,
    evaluationStatus,
  ] = await Promise.all([
    prisma.institution.count(),
    prisma.beneficiary.count(),
    prisma.evaluation.findMany({
      where: { status: "SYNCED" },
      distinct: ["beneficiaryId"],
      select: { beneficiaryId: true },
    }),
    prisma.beneficiary.groupBy({ by: ["category"], _count: true }),
    prisma.evaluation.groupBy({ by: ["classification"], _count: true, where: { status: "SYNCED" } }),
    prisma.user.groupBy({ by: ["role"], _count: true }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { user: true } }),
    prisma.beneficiary.groupBy({ by: ["municipality"], _count: true }),
    prisma.institution.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        municipality: true,
        _count: { select: { beneficiaries: true } },
      },
    }),
    prisma.evaluation.groupBy({ by: ["status"], _count: true }),
  ]);

  const surveyedIds = surveyedRows.map((item) => item.beneficiaryId);
  const surveyedByCategory = surveyedIds.length
    ? await prisma.beneficiary.groupBy({
        by: ["category"],
        where: { id: { in: surveyedIds } },
        _count: true,
      })
    : [];

  const categoryCount = Object.fromEntries(beneficiaries.map((item) => [item.category, item._count]));
  const surveyedCount = Object.fromEntries(surveyedByCategory.map((item) => [item.category, item._count]));
  const classificationCount = Object.fromEntries(
    evaluations.map((item) => [item.classification || "SIN_CLASIFICAR", item._count]),
  );

  return NextResponse.json({
    totals: {
      institutions,
      beneficiaries: beneficiaryCount,
      surveyed: surveyedIds.length,
      pending: Math.max(beneficiaryCount - surveyedIds.length, 0),
      coverage: beneficiaryCount ? Math.round((surveyedIds.length / beneficiaryCount) * 100) : 0,
    },
    beneficiaries: CATEGORIES.map((category) => ({
      category,
      count: categoryCount[category] || 0,
      surveyed: surveyedCount[category] || 0,
    })),
    evaluations: CLASSIFICATIONS.map((classification) => ({
      classification,
      count: classificationCount[classification] || 0,
    })),
    users,
    audits,
    byMunicipality: byMunicipality
      .map((item) => ({ municipality: item.municipality, count: item._count }))
      .sort((a, b) => b.count - a.count),
    byInstitution: byInstitution
      .map((item) => ({
        id: item.id,
        name: item.name,
        municipality: item.municipality,
        count: item._count.beneficiaries,
      }))
      .sort((a, b) => b.count - a.count),
    evaluationStatus: evaluationStatus.map((item) => ({ status: item.status, count: item._count })),
  });
}
