import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseWorkbook } from "@/lib/excel";
import { validateQuestionRows } from "@/lib/question-excel";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;

  const questionnaire = await prisma.questionnaire.findUnique({ where: { id } });
  if (!questionnaire) return NextResponse.json({ error: "Cuestionario no encontrado" }, { status: 404 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "El archivo es obligatorio" }, { status: 400 });
  }

  const rows = parseWorkbook(Buffer.from(await file.arrayBuffer()));
  const { valid, errors } = validateQuestionRows(rows);

  return NextResponse.json({
    fileName: file.name,
    totalRows: rows.length,
    ready: valid,
    errors,
  });
}
