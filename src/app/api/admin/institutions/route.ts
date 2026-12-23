import { NextResponse } from "next/server";
import { CoverageKind, LocationType, ZoneType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { findDepartment, findMunicipality } from "@/lib/colombia";
import { COVERAGE_KIND_OPTIONS, LOCATION_TYPE_OPTIONS, ZONE_OPTIONS } from "@/lib/constants";

export async function GET() {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const institutions = await prisma.institution.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { beneficiaries: true, assignments: true } },
    },
  });
  return NextResponse.json(institutions);
}

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();
  const kind = String(body.kind || "") as CoverageKind;
  const zone = String(body.zone || "") as ZoneType;
  const name = String(body.name || "").trim();
  const department = String(body.department || "").trim();
  const municipality = String(body.municipality || "").trim();
  const neighborhood = String(body.neighborhood || "").trim();
  const address = String(body.address || "").trim();
  const locationType = String(body.locationType || "") as LocationType;

  if (!COVERAGE_KIND_OPTIONS.includes(kind as (typeof COVERAGE_KIND_OPTIONS)[number])) {
    return NextResponse.json({ error: "Elige institución o comuna / vereda" }, { status: 400 });
  }
  if (!ZONE_OPTIONS.includes(zone as (typeof ZONE_OPTIONS)[number])) {
    return NextResponse.json({ error: "Selecciona rural o urbana" }, { status: 400 });
  }
  if (!LOCATION_TYPE_OPTIONS.includes(locationType as (typeof LOCATION_TYPE_OPTIONS)[number])) {
    return NextResponse.json({ error: "Selecciona el tipo de punto" }, { status: 400 });
  }
  if (!name || !department || !municipality || !neighborhood) {
    return NextResponse.json({ error: "Completa todos los campos" }, { status: 400 });
  }
  if (kind === "COMUNA_VEREDA" && !address) {
    return NextResponse.json({ error: "Completa la dirección" }, { status: 400 });
  }

  const selectedDepartment = findDepartment(department);
  const selectedMunicipality = findMunicipality(department, municipality);
  if (!selectedDepartment || !selectedMunicipality) {
    return NextResponse.json({ error: "Selecciona un departamento y un municipio de la lista" }, { status: 400 });
  }

  const institution = await prisma.institution.create({
    data: {
      name,
      department: selectedDepartment.name,
      municipality: selectedMunicipality.name,
      neighborhood,
      address: kind === "COMUNA_VEREDA" ? address : "",
      vereda: kind === "COMUNA_VEREDA" ? name : neighborhood,
      kind,
      zone,
      locationType,
      status: "ACTIVO",
    },
  });
  await audit({ userId: user.id, action: "CREATE", entity: "Institution", entityId: institution.id, after: institution });
  return NextResponse.json(institution);
}
