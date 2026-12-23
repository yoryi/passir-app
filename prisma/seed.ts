import { CoverageKind, PrismaClient, BeneficiaryCategory, Classification, Gender, LocationType, QuestionType, Role, ZoneType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DIMENSIONS = [
  "Familia",
  "Economía",
  "Emociones",
  "Violencias",
  "Redes de apoyo",
];

const QUESTIONS: Record<BeneficiaryCategory, { dimension: string; text: string }[]> = {
  NINO: [
    { dimension: "Familia", text: "¿El niño o niña convive con un adulto responsable de forma estable?" },
    { dimension: "Familia", text: "¿Hay acompañamiento familiar en las actividades escolares?" },
    { dimension: "Economía", text: "¿En el hogar se cubren alimentación y útiles básicos?" },
    { dimension: "Economía", text: "¿El niño o niña ha faltado a clases por falta de recursos?" },
    { dimension: "Emociones", text: "¿Se observa tristeza, miedo o aislamiento frecuente?" },
    { dimension: "Emociones", text: "¿El niño o niña expresa cómo se siente con facilidad?" },
    { dimension: "Violencias", text: "¿Hay indicios de maltrato, negligencia o violencia en el entorno?" },
    { dimension: "Violencias", text: "¿El niño o niña reporta acoso en la institución o comunidad?" },
    { dimension: "Redes de apoyo", text: "¿Cuenta con un adulto de confianza fuera del hogar?" },
    { dimension: "Redes de apoyo", text: "¿Participa en espacios comunitarios o institucionales de apoyo?" },
  ],
  MADRE_CABEZA: [
    { dimension: "Familia", text: "¿La madre cuenta con apoyo para el cuidado de sus hijos?" },
    { dimension: "Familia", text: "¿Existen conflictos familiares que afecten la convivencia?" },
    { dimension: "Economía", text: "¿Los ingresos actuales cubren las necesidades básicas del hogar?" },
    { dimension: "Economía", text: "¿Ha tenido que reducir alimentos por falta de dinero?" },
    { dimension: "Emociones", text: "¿Se siente sobrecargada o sin espacios de descanso?" },
    { dimension: "Emociones", text: "¿Ha sentido ansiedad o tristeza persistente en el último mes?" },
    { dimension: "Violencias", text: "¿Ha vivido violencia de pareja, intrafamiliar o comunitaria?" },
    { dimension: "Violencias", text: "¿Se siente segura en su vivienda y entorno?" },
    { dimension: "Redes de apoyo", text: "¿Tiene personas o instituciones a las que pueda acudir?" },
    { dimension: "Redes de apoyo", text: "¿Participa en redes comunitarias o programas de apoyo?" },
  ],
  ADULTO_MAYOR: [
    { dimension: "Familia", text: "¿El adulto mayor convive o tiene contacto regular con su familia?" },
    { dimension: "Familia", text: "¿Recibe cuidado cuando lo necesita?" },
    { dimension: "Economía", text: "¿Cuenta con ingresos o apoyo para alimentación y medicamentos?" },
    { dimension: "Economía", text: "¿Ha dejado de comprar medicamentos por falta de recursos?" },
    { dimension: "Emociones", text: "¿Se ha sentido solo, triste o sin ánimo de forma frecuente?" },
    { dimension: "Emociones", text: "¿Mantiene actividades que le resulten significativas?" },
    { dimension: "Violencias", text: "¿Ha sufrido abandono, maltrato o abuso económico?" },
    { dimension: "Violencias", text: "¿Se siente seguro en su vivienda?" },
    { dimension: "Redes de apoyo", text: "¿Tiene vecinos, familia o instituciones de apoyo cercanas?" },
    { dimension: "Redes de apoyo", text: "¿Puede pedir ayuda si tiene una emergencia?" },
  ],
};

const OPTIONS = [
  { label: "Nunca / No", value: "0", score: 0 },
  { label: "A veces", value: "1", score: 1 },
  { label: "Casi siempre", value: "2", score: 2 },
  { label: "Siempre / Sí", value: "3", score: 3 },
];

async function seedQuestionnaire(category: BeneficiaryCategory, name: string) {
  const questionnaire = await prisma.questionnaire.create({
    data: {
      name,
      category,
      evaluationType: "TAMIZAJE",
      roles: { create: [{ role: "DIGITADOR" }, { role: "PSICOLOGO" }, { role: "ADMIN" }] },
    },
  });

  const version = await prisma.questionnaireVersion.create({
    data: {
      questionnaireId: questionnaire.id,
      version: 1,
      status: "PUBLISHED",
      publishedAt: new Date(),
    },
  });

  const dimensionIds = new Map<string, string>();
  for (const [index, dimName] of DIMENSIONS.entries()) {
    const dimension = await prisma.dimension.create({
      data: {
        questionnaireVersionId: version.id,
        name: dimName,
        order: index + 1,
      },
    });
    dimensionIds.set(dimName, dimension.id);
    await prisma.classificationRule.create({
      data: {
        questionnaireVersionId: version.id,
        dimensionId: dimension.id,
        minScore: 0,
        maxScore: 2,
        classification: Classification.EN_MEJORIA,
      },
    });
    await prisma.classificationRule.create({
      data: {
        questionnaireVersionId: version.id,
        dimensionId: dimension.id,
        minScore: 3,
        maxScore: 4,
        classification: Classification.EN_PROCESO,
      },
    });
    await prisma.classificationRule.create({
      data: {
        questionnaireVersionId: version.id,
        dimensionId: dimension.id,
        minScore: 5,
        maxScore: 6,
        classification: Classification.EN_RIESGO,
      },
    });
  }

  for (const [index, item] of QUESTIONS[category].entries()) {
    const question = await prisma.question.create({
      data: {
        questionnaireVersionId: version.id,
        dimensionId: dimensionIds.get(item.dimension)!,
        code: `${category.slice(0, 3)}-${String(index + 1).padStart(2, "0")}`,
        text: item.text,
        type: QuestionType.SINGLE,
        required: true,
        order: index + 1,
        options: {
          create: OPTIONS.map((option, optionIndex) => ({
            ...option,
            order: optionIndex + 1,
          })),
        },
      },
      include: { options: true, dimension: true },
    });

    await prisma.questionnaireVersionQuestion.create({
      data: {
        questionnaireVersionId: version.id,
        questionId: question.id,
        order: question.order,
        snapshot: {
          id: question.id,
          code: question.code,
          text: question.text,
          type: question.type,
          required: question.required,
          order: question.order,
          dimension: question.dimension.name,
          options: question.options,
        },
      },
    });
  }

  await prisma.classificationRule.createMany({
    data: [
      { questionnaireVersionId: version.id, minScore: 0, maxScore: 10, classification: Classification.EN_MEJORIA },
      { questionnaireVersionId: version.id, minScore: 11, maxScore: 20, classification: Classification.EN_PROCESO },
      { questionnaireVersionId: version.id, minScore: 21, maxScore: 30, classification: Classification.EN_RIESGO },
    ],
  });
}

async function main() {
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

  const passwordHash = await bcrypt.hash("Passir2026", 10);

  const admin = await prisma.user.create({
    data: { email: "admin@passir.local", passwordHash, fullName: "Administrador Passir", role: Role.ADMIN },
  });
  const digitador = await prisma.user.create({
    data: { email: "digitador@passir.local", passwordHash, fullName: "María Digitadora", role: Role.DIGITADOR },
  });
  const psicologo = await prisma.user.create({
    data: { email: "psicologo@passir.local", passwordHash, fullName: "Dr. Gómez", role: Role.PSICOLOGO },
  });

  const school = await prisma.institution.create({
    data: {
      name: "I.E. Los Ángeles",
      department: "Atlántico",
      municipality: "Barranquilla",
      vereda: "La Playa",
      neighborhood: "La Playa",
      kind: CoverageKind.INSTITUCION,
      zone: ZoneType.URBANA,
      locationType: LocationType.INSTITUCION_EDUCATIVA,
    },
  });
  const point = await prisma.institution.create({
    data: {
      name: "El Carmen",
      department: "Atlántico",
      municipality: "Sabanalarga",
      vereda: "El Carmen",
      neighborhood: "El Carmen",
      kind: CoverageKind.COMUNA_VEREDA,
      zone: ZoneType.RURAL,
      locationType: LocationType.CONSULTORIO_COMUNITARIO,
    },
  });

  await prisma.territoryAssignment.createMany({
    data: [
      { userId: digitador.id, institutionId: school.id },
      { userId: digitador.id, institutionId: point.id },
      { userId: psicologo.id, institutionId: school.id },
      { userId: psicologo.id, institutionId: point.id },
    ],
  });

  await prisma.beneficiary.createMany({
    data: [
      { documentType: "TI", documentNumber: "1001", fullName: "Ana María Pérez", age: 10, gender: Gender.FEMENINO, category: "NINO", institutionId: school.id, educationalInstitution: school.name, municipality: school.municipality, vereda: school.vereda },
      { documentType: "TI", documentNumber: "1002", fullName: "Juan Rodríguez", age: 12, gender: Gender.MASCULINO, category: "NINO", institutionId: school.id, educationalInstitution: school.name, municipality: school.municipality, vereda: school.vereda },
      { documentType: "TI", documentNumber: "1003", fullName: "Sofía Martínez", age: 9, gender: Gender.FEMENINO, category: "NINO", institutionId: school.id, educationalInstitution: school.name, municipality: school.municipality, vereda: school.vereda },
      { documentType: "CC", documentNumber: "2001", fullName: "María Pérez", age: 34, gender: Gender.FEMENINO, category: "MADRE_CABEZA", institutionId: point.id, municipality: point.municipality, vereda: point.vereda },
      { documentType: "CC", documentNumber: "2002", fullName: "Luisa Gómez", age: 41, gender: Gender.FEMENINO, category: "MADRE_CABEZA", institutionId: point.id, municipality: point.municipality, vereda: point.vereda },
      { documentType: "CC", documentNumber: "3001", fullName: "Carlos Herrera", age: 72, gender: Gender.MASCULINO, category: "ADULTO_MAYOR", institutionId: point.id, municipality: point.municipality, vereda: point.vereda },
      { documentType: "CC", documentNumber: "3002", fullName: "Rosa Elena Díaz", age: 68, gender: Gender.FEMENINO, category: "ADULTO_MAYOR", institutionId: point.id, municipality: point.municipality, vereda: point.vereda },
    ],
  });

  await seedQuestionnaire("NINO", "Tamizaje de bienestar — Niños");
  await seedQuestionnaire("MADRE_CABEZA", "Tamizaje de bienestar — Madres cabeza de hogar");
  await seedQuestionnaire("ADULTO_MAYOR", "Tamizaje de bienestar — Adultos mayores");

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "SEED",
      entity: "SYSTEM",
      after: { message: "Datos iniciales del prototipo" },
    },
  });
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
