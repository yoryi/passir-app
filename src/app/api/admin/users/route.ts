import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function GET() {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const users = await prisma.user.findMany({
    orderBy: { fullName: "asc" },
    include: { assignments: { include: { institution: true } } },
  });
  return NextResponse.json(
    users.map((item) => ({
      id: item.id,
      email: item.email,
      fullName: item.fullName,
      role: item.role,
      active: item.active,
      assignments: item.assignments.map((assignment) => assignment.institution),
    })),
  );
}

export async function POST(request: Request) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const body = await request.json();
  const email = String(body.email || "").trim().toLowerCase();
  const fullName = String(body.fullName || "").trim();
  const password = String(body.password || "");
  const role = body.role as Role;
  if (!email || !fullName || !password || !role) {
    return NextResponse.json({ error: "Completa todos los campos" }, { status: 400 });
  }

  const created = await prisma.user.create({
    data: {
      email,
      fullName,
      role,
      passwordHash: await bcrypt.hash(password, 10),
    },
  });
  await audit({ userId: user.id, action: "CREATE", entity: "User", entityId: created.id, after: { email, role } });
  return NextResponse.json({ id: created.id, email: created.email, fullName: created.fullName, role: created.role });
}
