import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { workbookFromRows } from "@/lib/excel";
import type { ImportIssue } from "@/lib/excel";

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const body = await request.json();
  const errors = (body.errors || []) as ImportIssue[];
  const buffer = workbookFromRows(
    errors.map((error) => ({
      fila: error.rowNumber,
      error: error.message,
      ...error.raw,
    })),
    "errores",
  );
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=errores-importacion.xlsx",
    },
  });
}
