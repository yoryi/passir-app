import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const questionnaires = await prisma.questionnaire.findMany({
    include: {
      versions: { orderBy: { version: "desc" } },
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(questionnaires);
}
