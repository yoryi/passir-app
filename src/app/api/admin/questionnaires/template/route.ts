import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { workbookFromRows } from "@/lib/excel";
import { QUESTION_TEMPLATE_HEADERS } from "@/lib/question-excel";

export async function GET() {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const buffer = workbookFromRows(
    [
      {
        dimension: "Emociones",
        pregunta: "¿Se ha sentido triste o sin ánimo con frecuencia?",
        opcion_1: "Nunca / No",
        puntaje_1: 0,
        opcion_2: "A veces",
        puntaje_2: 1,
        opcion_3: "Casi siempre",
        puntaje_3: 2,
        opcion_4: "Siempre / Sí",
        puntaje_4: 3,
        obligatoria: "SI",
      },
    ],
    "preguntas",
    QUESTION_TEMPLATE_HEADERS,
  );

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=plantilla-preguntas-passir.xlsx",
    },
  });
}
