import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { workbookFromRows } from "@/lib/excel";
import { QUESTION_TEMPLATE_HEADERS } from "@/lib/question-excel";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;

  const questionnaire = await prisma.questionnaire.findUnique({
    where: { id },
    include: {
      versions: {
        orderBy: { version: "desc" },
        include: {
          questions: {
            orderBy: { order: "asc" },
            include: { options: { orderBy: { order: "asc" } }, dimension: true },
          },
        },
      },
    },
  });
  if (!questionnaire) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const current =
    questionnaire.versions.find((version) => version.status === "DRAFT") ||
    questionnaire.versions.find((version) => version.status === "PUBLISHED") ||
    questionnaire.versions[0];

  const rows = (current?.questions || []).map((question) => {
    const row: Record<string, unknown> = {
      dimension: question.dimension.name,
      pregunta: question.text,
      obligatoria: question.required ? "SI" : "NO",
    };
    question.options.slice(0, 4).forEach((option, index) => {
      row[`opcion_${index + 1}`] = option.label;
      row[`puntaje_${index + 1}`] = option.score;
    });
    return row;
  });

  const buffer = workbookFromRows(rows.length ? rows : [{}], "preguntas", QUESTION_TEMPLATE_HEADERS);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename=preguntas-${questionnaire.category.toLowerCase()}.xlsx`,
    },
  });
}
