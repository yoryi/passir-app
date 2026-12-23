import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["PSICOLOGO"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;
  const beneficiary = await prisma.beneficiary.findUnique({
    where: { id },
    include: {
      institution: true,
      evaluations: {
        orderBy: { submittedAt: "desc" },
        include: {
          answers: { include: { question: { include: { options: true, dimension: true } } } },
          dimensionResults: { include: { dimension: true } },
          version: true,
          revisions: { orderBy: { createdAt: "desc" } },
        },
      },
      activities: { orderBy: { scheduledAt: "desc" } },
    },
  });

  if (!beneficiary) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  return NextResponse.json(beneficiary);
}
