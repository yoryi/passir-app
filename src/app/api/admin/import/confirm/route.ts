import { NextResponse } from "next/server";
import { BeneficiaryCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { ImportIssue, ImportRow } from "@/lib/excel";

const BATCH = 100;

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();
  const institutionId = String(body.institutionId || "");
  const category = body.category as BeneficiaryCategory;
  const fileName = String(body.fileName || "archivo.xlsx");
  const ready = (body.ready || []) as ImportRow[];
  const duplicates = (body.duplicates || []) as ImportRow[];
  const errors = (body.errors || []) as ImportIssue[];

  const institution = await prisma.institution.findUnique({ where: { id: institutionId } });
  if (!institution) return NextResponse.json({ error: "Institución no encontrada" }, { status: 404 });

  let importedRows = 0;
  for (let i = 0; i < ready.length; i += BATCH) {
    const chunk = ready.slice(i, i + BATCH);
    const result = await prisma.beneficiary.createMany({
      data: chunk.map((row) => ({
        documentType: row.documentType,
        documentNumber: row.documentNumber,
        fullName: row.fullName,
        age: row.age,
        gender: row.gender,
        category,
        institutionId,
        educationalInstitution: row.educationalInstitution,
        municipality: institution.municipality,
        vereda: row.vereda || institution.vereda,
      })),
      skipDuplicates: true,
    });
    importedRows += result.count;
  }

  const job = await prisma.importJob.create({
    data: {
      institutionId,
      category,
      fileName,
      totalRows: ready.length + duplicates.length + errors.length,
      importedRows,
      duplicateRows: duplicates.length,
      errorRows: errors.length,
      errorReport: JSON.parse(JSON.stringify(errors)),
      createdById: user.id,
    },
  });

  await audit({
    userId: user.id,
    action: "IMPORT",
    entity: "ImportJob",
    entityId: job.id,
    after: { importedRows, duplicates: duplicates.length, errors: errors.length },
  });

  return NextResponse.json(job);
}
