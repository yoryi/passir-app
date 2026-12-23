import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { snapshotPublishedVersion } from "@/lib/questionnaires";
import { audit } from "@/lib/audit";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;
  const questionnaire = await prisma.questionnaire.findUnique({
    where: { id },
    include: {
      versions: {
        orderBy: { version: "desc" },
        include: {
          dimensions: { orderBy: { order: "asc" } },
          questions: {
            orderBy: { order: "asc" },
            include: { options: { orderBy: { order: "asc" } }, dimension: true },
          },
          rules: true,
        },
      },
    },
  });
  if (!questionnaire) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(questionnaire);
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;
  const body = await request.json();
  const action = String(body.action || "");

  const questionnaire = await prisma.questionnaire.findUnique({
    where: { id },
    include: { versions: { orderBy: { version: "desc" }, include: { questions: { include: { options: true } }, dimensions: true, rules: true } } },
  });
  if (!questionnaire) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  if (action === "create-draft") {
    const existingDraft = questionnaire.versions.find((version) => version.status === "DRAFT");
    if (existingDraft) return NextResponse.json(existingDraft);
    const source = questionnaire.versions.find((version) => version.status === "PUBLISHED") || questionnaire.versions[0];
    const nextVersion = (questionnaire.versions[0]?.version || 0) + 1;
    const draft = await prisma.questionnaireVersion.create({
      data: { questionnaireId: id, version: nextVersion, status: "DRAFT" },
    });

    const dimensionMap = new Map<string, string>();
    for (const dimension of source?.dimensions || []) {
      const created = await prisma.dimension.create({
        data: {
          questionnaireVersionId: draft.id,
          name: dimension.name,
          order: dimension.order,
          description: dimension.description,
        },
      });
      dimensionMap.set(dimension.id, created.id);
    }

    for (const question of source?.questions || []) {
      await prisma.question.create({
        data: {
          questionnaireVersionId: draft.id,
          dimensionId: dimensionMap.get(question.dimensionId)!,
          code: question.code,
          text: question.text,
          type: question.type,
          required: question.required,
          order: question.order,
          active: question.active,
          helpText: question.helpText,
          options: {
            create: question.options.map((option) => ({
              label: option.label,
              value: option.value,
              score: option.score,
              order: option.order,
            })),
          },
        },
      });
    }

    for (const rule of source?.rules || []) {
      await prisma.classificationRule.create({
        data: {
          questionnaireVersionId: draft.id,
          dimensionId: rule.dimensionId ? dimensionMap.get(rule.dimensionId) : null,
          minScore: rule.minScore,
          maxScore: rule.maxScore,
          classification: rule.classification,
          label: rule.label,
        },
      });
    }

    return NextResponse.json(draft);
  }

  if (action === "publish") {
    const draft = questionnaire.versions.find((version) => version.status === "DRAFT");
    if (!draft) return NextResponse.json({ error: "No hay borrador para publicar" }, { status: 400 });
    await prisma.questionnaireVersion.updateMany({
      where: { questionnaireId: id, status: "PUBLISHED" },
      data: { status: "ARCHIVED" },
    });
    const published = await prisma.questionnaireVersion.update({
      where: { id: draft.id },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    });
    await snapshotPublishedVersion(published.id);
    await audit({ userId: user.id, action: "PUBLISH", entity: "QuestionnaireVersion", entityId: published.id });
    return NextResponse.json(published);
  }

  if (action === "add-question") {
    const draft = questionnaire.versions.find((version) => version.status === "DRAFT");
    if (!draft) return NextResponse.json({ error: "Crea un borrador antes de editar" }, { status: 400 });
    const question = await prisma.question.create({
      data: {
        questionnaireVersionId: draft.id,
        dimensionId: String(body.dimensionId),
        code: String(body.code || `P-${Date.now()}`),
        text: String(body.text || "").trim(),
        type: body.type || "SINGLE",
        required: body.required !== false,
        order: Number(body.order || draft.questions.length + 1),
        options: {
          create: (body.options || []).map((option: { label: string; value: string; score: number }, index: number) => ({
            label: option.label,
            value: option.value,
            score: Number(option.score || 0),
            order: index + 1,
          })),
        },
      },
    });
    return NextResponse.json(question);
  }

  if (action === "update-question") {
    const question = await prisma.question.update({
      where: { id: String(body.questionId) },
      data: {
        text: body.text,
        active: body.active,
        order: body.order,
        required: body.required,
      },
    });
    return NextResponse.json(question);
  }

  if (action === "add-dimension") {
    const draft = questionnaire.versions.find((version) => version.status === "DRAFT");
    if (!draft) return NextResponse.json({ error: "Crea un borrador antes de editar" }, { status: 400 });
    const dimension = await prisma.dimension.create({
      data: {
        questionnaireVersionId: draft.id,
        name: String(body.name || "").trim(),
        order: Number(body.order || draft.dimensions.length + 1),
      },
    });
    return NextResponse.json(dimension);
  }

  if (action === "save-rules") {
    const draft = questionnaire.versions.find((version) => version.status === "DRAFT");
    if (!draft) return NextResponse.json({ error: "Crea un borrador antes de editar" }, { status: 400 });
    await prisma.classificationRule.deleteMany({ where: { questionnaireVersionId: draft.id, dimensionId: null } });
    await prisma.classificationRule.createMany({
      data: (body.rules || []).map((rule: { minScore: number; maxScore: number; classification: "EN_RIESGO" | "EN_PROCESO" | "EN_MEJORIA" }) => ({
        questionnaireVersionId: draft.id,
        minScore: Number(rule.minScore),
        maxScore: Number(rule.maxScore),
        classification: rule.classification,
      })),
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Acción no soportada" }, { status: 400 });
}
