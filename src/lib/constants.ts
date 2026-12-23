import type { BeneficiaryCategory, Classification, Role, SurveyStatus } from "@prisma/client";

export const CATEGORY_LABELS: Record<BeneficiaryCategory, string> = {
  NINO: "Niños",
  MADRE_CABEZA: "Madres cabeza de hogar",
  ADULTO_MAYOR: "Adultos mayores",
};

export const CATEGORY_SLUGS: Record<string, BeneficiaryCategory> = {
  ninos: "NINO",
  madres: "MADRE_CABEZA",
  "adultos-mayores": "ADULTO_MAYOR",
};

export const CATEGORY_TO_SLUG: Record<BeneficiaryCategory, string> = {
  NINO: "ninos",
  MADRE_CABEZA: "madres",
  ADULTO_MAYOR: "adultos-mayores",
};

export const CLASSIFICATION_LABELS: Record<Classification, string> = {
  EN_RIESGO: "Riesgo alto",
  EN_PROCESO: "Riesgo moderado",
  EN_MEJORIA: "Riesgo bajo",
};

export const STATUS_LABELS: Record<SurveyStatus, string> = {
  DRAFT: "Borrador",
  COMPLETED: "Completada",
  PENDING_SYNC: "Pendiente de envío",
  SYNCING: "Enviando",
  SYNCED: "Sincronizada",
  SYNC_ERROR: "Error de sincronización",
};

export const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/admin",
  DIGITADOR: "/digitador",
  PSICOLOGO: "/psicologo",
};

export const MAX_UPDATES_AFTER_FIRST_SEND = 2;

export const LOCATION_TYPE_LABELS: Record<string, string> = {
  INSTITUCION_EDUCATIVA: "Institución educativa",
  CONSULTORIO_COMUNITARIO: "Consultorio comunitario de atención psicológica",
  UNIDAD_MOVIL: "Unidad móvil",
  PUNTO_TERRITORIAL: "Punto territorial",
};

export const ZONE_LABELS: Record<string, string> = {
  RURAL: "Rural",
  URBANA: "Urbana",
};

export const COVERAGE_KIND_LABELS: Record<string, string> = {
  INSTITUCION: "Institución",
  COMUNA_VEREDA: "Comuna / Vereda",
};

export const LOCATION_TYPE_OPTIONS = [
  "INSTITUCION_EDUCATIVA",
  "CONSULTORIO_COMUNITARIO",
  "UNIDAD_MOVIL",
] as const;

export const ZONE_OPTIONS = ["RURAL", "URBANA"] as const;
export const COVERAGE_KIND_OPTIONS = ["INSTITUCION", "COMUNA_VEREDA"] as const;
