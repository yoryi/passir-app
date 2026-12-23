import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getPublishedQuestionnaire, questionnaireForDigitador } from "@/lib/questionnaires";

export async function GET() {
  const user = await requireUser(["DIGITADOR"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const institutions = await prisma.institution.findMany({
    where: { status: "ACTIVO" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, municipality: true, vereda: true, locationType: true },
  });
  const beneficiaries = await prisma.beneficiary.findMany({
    where: { institutionId: { in: institutions.map((item) => item.id) }, status: "ACTIVO" },
    include: {
      institution: true,
      evaluations: {
        where: { digitadorId: user.id },
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
    },
    orderBy: { fullName: "asc" },
  });

  const published = {
    NINO: await getPublishedQuestionnaire("NINO"),
    MADRE_CABEZA: await getPublishedQuestionnaire("MADRE_CABEZA"),
    ADULTO_MAYOR: await getPublishedQuestionnaire("ADULTO_MAYOR"),
  };
  const questionnaires = {
    NINO: published.NINO ? questionnaireForDigitador(published.NINO) : null,
    MADRE_CABEZA: published.MADRE_CABEZA ? questionnaireForDigitador(published.MADRE_CABEZA) : null,
    ADULTO_MAYOR: published.ADULTO_MAYOR ? questionnaireForDigitador(published.ADULTO_MAYOR) : null,
  };

  return NextResponse.json({
    downloadedAt: new Date().toISOString(),
    user: { id: user.id, fullName: user.fullName },
    institutions,
    beneficiaries: beneficiaries.map((item) => ({
      id: item.id,
      fullName: item.fullName,
      age: item.age,
      gender: item.gender,
      category: item.category,
      vereda: item.vereda,
      municipality: item.municipality,
      institutionId: item.institutionId,
      institutionName: item.institution.name,
      educationalInstitution: item.educationalInstitution,
      latestEvaluation: item.evaluations[0]
        ? {
            id: item.evaluations[0].id,
            clientUuid: item.evaluations[0].clientUuid,
            status: item.evaluations[0].status,
            locked: item.evaluations[0].locked,
            updateCount: item.evaluations[0].updateCount,
          }
        : null,
    })),
    questionnaires,
  });
}
