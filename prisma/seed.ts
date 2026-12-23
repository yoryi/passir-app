import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ensureOfficialQuestionnaires } from "./official-questionnaires";

const prisma = new PrismaClient();

async function resetAll() {
  await prisma.answer.deleteMany();
  await prisma.dimensionResult.deleteMany();
  await prisma.evaluationRevision.deleteMany();
  await prisma.evaluation.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.questionnaireVersionQuestion.deleteMany();
  await prisma.questionOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.classificationRule.deleteMany();
  await prisma.dimension.deleteMany();
  await prisma.questionnaireVersion.deleteMany();
  await prisma.questionnaireRole.deleteMany();
  await prisma.questionnaire.deleteMany();
  await prisma.importJob.deleteMany();
  await prisma.beneficiary.deleteMany();
  await prisma.territoryAssignment.deleteMany();
  await prisma.institution.deleteMany();
  await prisma.syncLog.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  const reset = process.env.SEED_RESET === "1";
  const userCount = await prisma.user.count();

  if (userCount > 0 && !reset) {
    await ensureOfficialQuestionnaires(prisma);
    console.log("Seed: perfiles ya existen. Cuestionarios oficiales verificados.");
    return;
  }

  if (reset) {
    await resetAll();
  }

  const passwordHash = await bcrypt.hash("Passir2026", 10);

  await prisma.user.create({
    data: { email: "admin@passir.local", passwordHash, fullName: "Administrador Passir", role: Role.ADMIN },
  });
  await prisma.user.create({
    data: { email: "digitador@passir.local", passwordHash, fullName: "María Digitadora", role: Role.DIGITADOR },
  });
  await prisma.user.create({
    data: { email: "psicologo@passir.local", passwordHash, fullName: "Dr. Gómez", role: Role.PSICOLOGO },
  });

  await ensureOfficialQuestionnaires(prisma);

  console.log("Seed listo: 3 perfiles y cuestionarios oficiales.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
