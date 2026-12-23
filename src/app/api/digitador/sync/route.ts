import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { computeEvaluationScores, missingRequired } from "@/lib/scoring";
import { MAX_UPDATES_AFTER_FIRST_SEND } from "@/lib/constants";
import { audit } from "@/lib/audit";

type SyncItem = {
  clientUuid: string;
  beneficiaryId: string;
  questionnaireVersionId: string;
  answers: { questionId: string; value: unknown }[];
  completed: boolean;
};

export async function POST(request: Request) {
  const user = await requireUser(["DIGITADOR"]);
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await request.json();
  const items = (body.items || []) as SyncItem[];
  const results = [];

  for (const item of items) {
    try {
      const beneficiary = await prisma.beneficiary.findUnique({
        where: { id: item.beneficiaryId },
        include: { institution: true },
      });
      if (!beneficiary || beneficiary.institution.status !== "ACTIVO") {
        results.push({ clientUuid: item.clientUuid, ok: false, error: "Beneficiario no disponible" });
        continue;
      }

      const version = await prisma.questionnaireVersion.findUnique({
        where: { id: item.questionnaireVersionId },
        include: {
          questions: { include: { options: true } },
          rules: true,
        },
      });
      if (!version || (version.status !== "PUBLISHED" && version.status !== "ARCHIVED")) {
        results.push({ clientUuid: item.clientUuid, ok: false, error: "Versión de cuestionario inválida" });
        continue;
      }

      if (item.completed) {
        const missing = missingRequired(version.questions, item.answers);
        if (missing.length) {
          results.push({ clientUuid: item.clientUuid, ok: false, error: "Faltan respuestas obligatorias" });
          continue;
        }
      }

      const scores = computeEvaluationScores(version.questions, item.answers, version.rules);
      const existing = await prisma.evaluation.findUnique({
        where: { clientUuid: item.clientUuid },
        include: { answers: true },
      });

      if (existing?.locked) {
        results.push({ clientUuid: item.clientUuid, ok: false, error: "Registro bloqueado", locked: true });
        continue;
      }

      if (existing && existing.digitadorId !== user.id) {
        results.push({ clientUuid: item.clientUuid, ok: false, error: "La encuesta pertenece a otro digitador" });
        continue;
      }

      const isUpdate = Boolean(existing && existing.submittedAt);
      if (isUpdate && existing && existing.updateCount >= MAX_UPDATES_AFTER_FIRST_SEND) {
        await prisma.evaluation.update({ where: { id: existing.id }, data: { locked: true } });
        results.push({ clientUuid: item.clientUuid, ok: false, error: "Se agotaron las actualizaciones", locked: true });
        continue;
      }

      const evaluation = await prisma.$transaction(async (tx) => {
        const saved = existing
          ? await tx.evaluation.update({
              where: { id: existing.id },
              data: {
                status: item.completed ? "SYNCED" : "DRAFT",
                classification: item.completed ? scores.classification : existing.classification,
                totalScore: item.completed ? scores.totalScore : existing.totalScore,
                submittedAt: item.completed ? existing.submittedAt ?? new Date() : existing.submittedAt,
                syncedAt: new Date(),
                lastError: null,
                updateCount: isUpdate && item.completed ? existing.updateCount + 1 : existing.updateCount,
                locked: isUpdate && item.completed ? existing.updateCount + 1 >= MAX_UPDATES_AFTER_FIRST_SEND : existing.locked,
              },
            })
          : await tx.evaluation.create({
              data: {
                clientUuid: item.clientUuid,
                beneficiaryId: item.beneficiaryId,
                questionnaireVersionId: item.questionnaireVersionId,
                digitadorId: user.id,
                status: item.completed ? "SYNCED" : "DRAFT",
                classification: item.completed ? scores.classification : null,
                totalScore: item.completed ? scores.totalScore : null,
                submittedAt: item.completed ? new Date() : null,
                syncedAt: new Date(),
              },
            });

        if (existing) {
          await tx.evaluationRevision.create({
            data: {
              evaluationId: existing.id,
              revisionNumber: existing.updateCount + 1,
              createdById: user.id,
              snapshot: { answers: existing.answers, status: existing.status, classification: existing.classification },
            },
          });
          await tx.answer.deleteMany({ where: { evaluationId: existing.id } });
          await tx.dimensionResult.deleteMany({ where: { evaluationId: existing.id } });
        }

        if (item.answers.length) {
          await tx.answer.createMany({
            data: scores.answerScores.map((answer) => ({
              evaluationId: saved.id,
              questionId: answer.questionId,
              value: answer.value as object,
              score: answer.score,
            })),
          });
        }

        if (item.completed) {
          await tx.dimensionResult.createMany({
            data: scores.dimensions.map((dimension) => ({
              evaluationId: saved.id,
              dimensionId: dimension.dimensionId,
              score: dimension.score,
              classification: dimension.classification,
            })),
          });
        }

        return saved;
      });

      await prisma.syncLog.create({
        data: { userId: user.id, clientUuid: item.clientUuid, status: "SYNCED" },
      });
      await audit({
        userId: user.id,
        action: isUpdate ? "UPDATE_EVALUATION" : "SYNC_EVALUATION",
        entity: "Evaluation",
        entityId: evaluation.id,
        after: { clientUuid: item.clientUuid, status: evaluation.status, updateCount: evaluation.updateCount },
      });

      results.push({
        clientUuid: item.clientUuid,
        ok: true,
        serverId: evaluation.id,
        status: evaluation.status,
        updateCount: evaluation.updateCount,
        locked: evaluation.locked,
        classification: evaluation.classification,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error de sincronización";
      await prisma.syncLog.create({
        data: { userId: user.id, clientUuid: item.clientUuid, status: "SYNC_ERROR", error: message },
      });
      results.push({ clientUuid: item.clientUuid, ok: false, error: message });
    }
  }

  return NextResponse.json({ results });
}
