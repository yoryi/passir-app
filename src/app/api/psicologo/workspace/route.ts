import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser(["PSICOLOGO"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const institutions = await prisma.institution.findMany({
    where: { status: "ACTIVO" },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      municipality: true,
      vereda: true,
      neighborhood: true,
      kind: true,
      locationType: true,
      _count: { select: { beneficiaries: { where: { status: "ACTIVO" } } } },
    },
  });

  const beneficiaries = await prisma.beneficiary.findMany({
    where: { status: "ACTIVO", institution: { status: "ACTIVO" } },
    select: { vereda: true, municipality: true },
  });

  const veredaMap = new Map<string, { vereda: string; municipalities: Set<string>; people: number }>();
  for (const institution of institutions) {
    if (institution.kind !== "COMUNA_VEREDA") continue;
    const current = veredaMap.get(institution.vereda) || {
      vereda: institution.vereda,
      municipalities: new Set<string>(),
      people: 0,
    };
    current.municipalities.add(institution.municipality);
    veredaMap.set(institution.vereda, current);
  }
  for (const person of beneficiaries) {
    const current = veredaMap.get(person.vereda) || {
      vereda: person.vereda,
      municipalities: new Set<string>(),
      people: 0,
    };
    current.municipalities.add(person.municipality);
    current.people += 1;
    veredaMap.set(person.vereda, current);
  }

  return NextResponse.json({
    institutions: institutions
      .filter((item) => item.kind === "INSTITUCION")
      .map((item) => ({
        id: item.id,
        name: item.name,
        municipality: item.municipality,
        vereda: item.neighborhood || item.vereda,
        locationType: item.locationType,
        people: item._count.beneficiaries,
      })),
    veredas: [...veredaMap.values()]
      .map((item) => ({
        vereda: item.vereda,
        municipalities: [...item.municipalities].sort(),
        people: item.people,
      }))
      .sort((a, b) => a.vereda.localeCompare(b.vereda, "es")),
  });
}
