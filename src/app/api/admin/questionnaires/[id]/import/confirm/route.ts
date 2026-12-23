import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { snapshotPublishedVersion } from "@/lib/questionnaires";
import type { QuestionImportRow } from "@/lib/question-excel";

async function ensureDraft(questionnaireId: string) {
  const questionnaire = await prisma.questionnaire.findUnique({
    where: { id: questionnaireId },
    include: {
      versions: {
        orderBy: { version: "desc" },
        include: { questions: { include: { options: true } }, dimensions: true, rules: true },
      },
    },
  });
  if (!questionnaire) return null;

  const existingDraft = questionnaire.versions.find((version) => version.status === "DRAFT");
  if (existingDraft) return existingDraft;

  const source = questionnaire.versions.find((version) => version.status === "PUBLISHED") || questionnaire.versions[0];
  const nextVersion = (questionnaire.versions[0]?.version || 0) + 1;
  const draft = await prisma.questionnaireVersion.create({
    data: { questionnaireId, version: nextVersion, status: "DRAFT" },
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

  return prisma.questionnaireVersion.findUniqueOrThrow({
    where: { id: draft.id },
    include: { questions: { include: { options: true } }, dimensions: true, rules: true },
  });
}

function rulesForMax(maxScore: number) {
  const max = Math.max(maxScore, 0);
  const third = Math.max(1, Math.round(max / 3) || 1);
  return [
    { minScore: 0, maxScore: Math.min(third, max), classification: "EN_MEJORIA" as const },
    { minScore: Math.min(third + 1, max), maxScore: Math.min(third * 2, max), classification: "EN_PROCESO" as const },
    { minScore: Math.min(third * 2 + 1, max), maxScore: max, classification: "EN_RIESGO" as const },
  ];
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["ADMIN"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;
  const body = await request.json();
  const ready = (body.ready || []) as QuestionImportRow[];
  if (!ready.length) return NextResponse.json({ error: "No hay preguntas listas para importar" }, { status: 400 });

  const draft = await ensureDraft(id);
  if (!draft) return NextResponse.json({ error: "Cuestionario no encontrado" }, { status: 404 });

  await prisma.question.deleteMany({ where: { questionnaireVersionId: draft.id } });

  const existingDimensions = await prisma.dimension.findMany({
    where: { questionnaireVersionId: draft.id },
  });
  const dimensionMap = new Map(existingDimensions.map((item) => [item.name.toLowerCase(), item]));
  const usedDimensionIds = new Set<string>();
  const dimensionMax = new Map<string, number>();

  for (const [index, row] of ready.entries()) {
    const key = row.dimension.toLowerCase();
    let dimension = dimensionMap.get(key);
    if (!dimension) {
      dimension = await prisma.dimension.create({
        data: {
          questionnaireVersionId: draft.id,
          name: row.dimension,
          order: dimensionMap.size + 1,
        },
      });
      dimensionMap.set(key, dimension);
    }
    usedDimensionIds.add(dimension.id);

    await prisma.question.create({
      data: {
        questionnaireVersionId: draft.id,
        dimensionId: dimension.id,
        code: `P-${index + 1}`,
        text: row.text,
        type: "SINGLE",
        required: row.required,
        order: index + 1,
        options: {
          create: row.options.map((option, optionIndex) => ({
            label: option.label,
            value: option.value,
            score: option.score,
            order: optionIndex + 1,
          })),
        },
      },
    });

    const questionMax = Math.max(...row.options.map((option) => option.score), 0);
    dimensionMax.set(dimension.id, (dimensionMax.get(dimension.id) || 0) + questionMax);
  }

  const unused = existingDimensions.filter((item) => !usedDimensionIds.has(item.id));
  if (unused.length) {
    await prisma.classificationRule.deleteMany({
      where: { questionnaireVersionId: draft.id, dimensionId: { in: unused.map((item) => item.id) } },
    });
    await prisma.dimension.deleteMany({ where: { id: { in: unused.map((item) => item.id) } } });
  }

  await prisma.classificationRule.deleteMany({
    where: { questionnaireVersionId: draft.id, dimensionId: { in: [...usedDimensionIds] } },
  });
  await prisma.classificationRule.createMany({
    data: [...usedDimensionIds].flatMap((dimensionId) =>
      rulesForMax(dimensionMax.get(dimensionId) || 0).map((rule) => ({
        questionnaireVersionId: draft.id,
        dimensionId,
        ...rule,
      })),
    ),
  });

  await prisma.questionnaireVersion.updateMany({
    where: { questionnaireId: id, status: "PUBLISHED" },
    data: { status: "ARCHIVED" },
  });
  const published = await prisma.questionnaireVersion.update({
    where: { id: draft.id },
    data: { status: "PUBLISHED", publishedAt: new Date() },
  });
  await snapshotPublishedVersion(published.id);

  await audit({
    userId: user.id,
    action: "IMPORT",
    entity: "QuestionnaireVersion",
    entityId: published.id,
    after: { updated: ready.length, fileName: body.fileName || null, version: published.version },
  });

  return NextResponse.json({ imported: ready.length, version: published.version, updated: true });
}
