import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { workbookFromRows } from "@/lib/excel";

export async function GET() {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const buffer = workbookFromRows([
    {
      tipo_documento: "TI",
      numero_documento: "123456",
      nombre_completo: "Nombre Apellido",
      edad: 10,
      genero: "FEMENINO",
      vereda: "La Playa",
      institucion_educativa: "",
    },
  ]);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=plantilla-passir.xlsx",
    },
  });
}
