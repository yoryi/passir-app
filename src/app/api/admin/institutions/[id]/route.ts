import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;

  const institution = await prisma.institution.findUnique({
    where: { id },
    include: {
      beneficiaries: {
        orderBy: { fullName: "asc" },
        include: {
          evaluations: {
            where: { status: "SYNCED" },
            orderBy: [{ submittedAt: "desc" }, { updatedAt: "desc" }],
            take: 1,
            select: {
              status: true,
              classification: true,
              totalScore: true,
              submittedAt: true,
              syncedAt: true,
            },
          },
        },
      },
      imports: { orderBy: { createdAt: "desc" }, include: { createdBy: true } },
    },
  });
  if (!institution) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  return NextResponse.json({
    ...institution,
    beneficiaries: institution.beneficiaries.map((item) => {
      const evaluation = item.evaluations[0] || null;
      return {
        id: item.id,
        documentType: item.documentType,
        documentNumber: item.documentNumber,
        fullName: item.fullName,
        age: item.age,
        gender: item.gender,
        category: item.category,
        municipality: item.municipality,
        vereda: item.vereda,
        surveyed: Boolean(evaluation),
        evaluation,
      };
    }),
  });
}
