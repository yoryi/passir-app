import { prisma } from "./prisma";
import type { BeneficiaryCategory } from "@prisma/client";

export async function getPublishedQuestionnaire(category: BeneficiaryCategory) {
  const questionnaire = await prisma.questionnaire.findFirst({
    where: { category },
    include: {
      versions: {
        where: { status: "PUBLISHED" },
        orderBy: { version: "desc" },
        take: 1,
        include: {
          dimensions: { orderBy: { order: "asc" } },
          questions: {
            where: { active: true },
            orderBy: { order: "asc" },
            include: { options: { orderBy: { order: "asc" } }, dimension: true },
          },
          rules: true,
        },
      },
    },
  });

  const version = questionnaire?.versions[0];
  if (!questionnaire || !version) return null;

  return {
    id: questionnaire.id,
    name: questionnaire.name,
    category: questionnaire.category,
    evaluationType: questionnaire.evaluationType,
    versionId: version.id,
    version: version.version,
    dimensions: version.dimensions,
    questions: version.questions.map((question) => ({
      id: question.id,
      code: question.code,
      text: question.text,
      type: question.type,
      required: question.required,
      order: question.order,
      helpText: question.helpText,
      isRedFlag: question.isRedFlag,
      dimensionId: question.dimensionId,
      dimensionName: question.dimension.name,
      options: question.options.map((option) => ({
        id: option.id,
        label: option.label,
        value: option.value,
        score: option.score,
        order: option.order,
      })),
    })),
    rules: version.rules,
  };
}

function digitadorHelpText(helpText: string | null, isRedFlag: boolean) {
  if (!helpText) return helpText;
  if (!isRedFlag && !/bandera roja/i.test(helpText)) return helpText;
  return helpText
    .replace(/bandera roja familiar\s*·\s*/i, "")
    .replace(/bandera roja escolar\s*·\s*/i, "")
    .replace(/bandera roja directa\s*·\s*/i, "")
    .replace(/dimensi[oó]n e\s*·\s*bandera roja\s*\(riesgo cr[ií]tico\)/i, "Dimensión E")
    .replace(/bandera roja/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function digitadorDimensionName(name: string) {
  return name === "Banderas rojas" ? "Dimensión E" : name;
}

export function questionnaireForDigitador(
  questionnaire: NonNullable<Awaited<ReturnType<typeof getPublishedQuestionnaire>>>,
) {
  return {
    id: questionnaire.id,
    name: questionnaire.name,
    category: questionnaire.category,
    evaluationType: questionnaire.evaluationType,
    versionId: questionnaire.versionId,
    version: questionnaire.version,
    dimensions: questionnaire.dimensions.map((dimension) => ({
      id: dimension.id,
      name: digitadorDimensionName(dimension.name),
      order: dimension.order,
    })),
    questions: questionnaire.questions.map((question) => ({
      id: question.id,
      code: question.code,
      text: question.text,
      type: question.type,
      required: question.required,
      order: question.order,
      helpText: digitadorHelpText(question.helpText, question.isRedFlag),
      dimensionId: question.dimensionId,
      dimensionName: digitadorDimensionName(question.dimensionName),
      options: question.options.map((option) => ({
        id: option.id,
        label: option.label,
        value: option.value,
        order: option.order,
      })),
    })),
  };
}

export async function snapshotPublishedVersion(versionId: string) {
  const questions = await prisma.question.findMany({
    where: { questionnaireVersionId: versionId, active: true },
    include: { options: { orderBy: { order: "asc" } }, dimension: true },
    orderBy: { order: "asc" },
  });

  await prisma.questionnaireVersionQuestion.deleteMany({
    where: { questionnaireVersionId: versionId },
  });

  for (const question of questions) {
    await prisma.questionnaireVersionQuestion.create({
      data: {
        questionnaireVersionId: versionId,
        questionId: question.id,
        order: question.order,
        snapshot: {
          id: question.id,
          code: question.code,
          text: question.text,
          type: question.type,
          required: question.required,
          order: question.order,
          isRedFlag: question.isRedFlag,
          helpText: question.helpText,
          dimension: question.dimension.name,
          options: question.options,
        },
      },
    });
  }
}
