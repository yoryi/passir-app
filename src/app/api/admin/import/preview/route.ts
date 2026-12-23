import { NextResponse } from "next/server";
import { BeneficiaryCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseWorkbook, validateRows } from "@/lib/excel";

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  const institutionId = String(form.get("institutionId") || "");
  const category = String(form.get("category") || "") as BeneficiaryCategory;
  if (!(file instanceof File) || !institutionId || !category) {
    return NextResponse.json({ error: "Archivo, institución y categoría son obligatorios" }, { status: 400 });
  }

  const institution = await prisma.institution.findUnique({ where: { id: institutionId } });
  if (!institution) return NextResponse.json({ error: "Institución no encontrada" }, { status: 404 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const rows = parseWorkbook(buffer);
  const { valid, errors } = validateRows(rows, category);

  const existing = await prisma.beneficiary.findMany({
    where: {
      category,
      documentNumber: { in: valid.map((row) => row.documentNumber) },
    },
    select: { documentNumber: true, fullName: true, institutionId: true },
  });
  const existingSet = new Set(existing.map((item) => item.documentNumber));
  const duplicates = valid.filter((row) => existingSet.has(row.documentNumber));
  const ready = valid.filter((row) => !existingSet.has(row.documentNumber));

  return NextResponse.json({
    institution,
    category,
    fileName: file.name,
    totalRows: rows.length,
    ready,
    duplicates,
    errors,
  });
}
