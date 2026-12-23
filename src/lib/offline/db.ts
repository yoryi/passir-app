import Dexie, { type Table } from "dexie";
import { decryptJson, encryptJson } from "./crypto";

export type LocalBeneficiary = {
  id: string;
  fullName: string;
  age: number;
  gender: string;
  category: string;
  vereda: string;
  municipality: string;
  institutionId: string;
  institutionName: string;
  educationalInstitution: string | null;
  latestEvaluation: {
    id: string;
    clientUuid: string;
    status: string;
    locked: boolean;
    updateCount: number;
    classification: string | null;
  } | null;
};

export type LocalInstitution = {
  id: string;
  name: string;
  municipality: string;
  vereda: string;
  locationType: string;
};

export type LocalQuestionnaire = {
  id: string;
  name: string;
  category: string;
  versionId: string;
  version: number;
  dimensions: { id: string; name: string; order: number }[];
  questions: {
    id: string;
    code: string;
    text: string;
    type: string;
    required: boolean;
    order: number;
    dimensionId: string;
    dimensionName: string;
    options: { id: string; label: string; value: string; score: number }[];
  }[];
};

export type LocalEvaluation = {
  clientUuid: string;
  beneficiaryId: string;
  beneficiaryName: string;
  category: string;
  questionnaireVersionId: string;
  answers: { questionId: string; value: unknown }[];
  status: "DRAFT" | "COMPLETED" | "PENDING_SYNC" | "SYNCING" | "SYNCED" | "SYNC_ERROR";
  locked: boolean;
  updateCount: number;
  lastError?: string;
  updatedAt: string;
};

type EncryptedRow = { id: string; payload: string };

class PassirDB extends Dexie {
  beneficiaries!: Table<EncryptedRow, string>;
  institutions!: Table<EncryptedRow, string>;
  questionnaires!: Table<EncryptedRow, string>;
  evaluations!: Table<EncryptedRow, string>;
  meta!: Table<{ key: string; value: string }, string>;

  constructor() {
    super("passir-offline");
    this.version(1).stores({
      beneficiaries: "id",
      questionnaires: "id",
      evaluations: "id",
      meta: "key",
    });
    this.version(2).stores({
      beneficiaries: "id",
      institutions: "id",
      questionnaires: "id",
      evaluations: "id",
      meta: "key",
    });
  }
}

export const db = new PassirDB();

async function putEncrypted(table: Table<EncryptedRow, string>, id: string, value: unknown) {
  await table.put({ id, payload: await encryptJson(value) });
}

async function readAll<T>(table: Table<EncryptedRow, string>) {
  const rows = await table.toArray();
  const items: T[] = [];
  for (const row of rows) {
    try {
      items.push(await decryptJson<T>(row.payload));
    } catch {
      await table.delete(row.id);
    }
  }
  return items;
}

export async function saveBootstrap(data: {
  beneficiaries: LocalBeneficiary[];
  institutions?: LocalInstitution[];
  questionnaires: Record<string, LocalQuestionnaire | null>;
  downloadedAt: string;
}) {
  const beneficiaryRows: { id: string; payload: string }[] = [];
  for (const beneficiary of data.beneficiaries) {
    beneficiaryRows.push({ id: beneficiary.id, payload: await encryptJson(beneficiary) });
  }
  const institutionRows: { id: string; payload: string }[] = [];
  for (const institution of data.institutions || []) {
    institutionRows.push({ id: institution.id, payload: await encryptJson(institution) });
  }
  const questionnaireRows: { id: string; payload: string }[] = [];
  for (const [category, questionnaire] of Object.entries(data.questionnaires)) {
    if (questionnaire) questionnaireRows.push({ id: category, payload: await encryptJson(questionnaire) });
  }
  await db.transaction("rw", db.beneficiaries, db.institutions, db.questionnaires, db.meta, async () => {
    await db.beneficiaries.clear();
    await db.institutions.clear();
    await db.questionnaires.clear();
    await db.beneficiaries.bulkPut(beneficiaryRows);
    await db.institutions.bulkPut(institutionRows);
    await db.questionnaires.bulkPut(questionnaireRows);
    await db.meta.put({ key: "downloadedAt", value: data.downloadedAt });
  });
}

export async function getBeneficiaries() {
  return readAll<LocalBeneficiary>(db.beneficiaries);
}

export async function getInstitutions() {
  return readAll<LocalInstitution>(db.institutions);
}

export async function getQuestionnaire(category: string) {
  const row = await db.questionnaires.get(category);
  if (!row) return null;
  try {
    return await decryptJson<LocalQuestionnaire>(row.payload);
  } catch {
    await db.questionnaires.delete(category);
    return null;
  }
}

export async function saveEvaluation(evaluation: LocalEvaluation) {
  await putEncrypted(db.evaluations, evaluation.clientUuid, evaluation);
}

export async function getEvaluation(clientUuid: string) {
  const row = await db.evaluations.get(clientUuid);
  if (!row) return null;
  try {
    return await decryptJson<LocalEvaluation>(row.payload);
  } catch {
    await db.evaluations.delete(clientUuid);
    return null;
  }
}

export async function getEvaluations() {
  return readAll<LocalEvaluation>(db.evaluations);
}

export async function getEvaluationByBeneficiary(beneficiaryId: string) {
  const all = await getEvaluations();
  return all.find((item) => item.beneficiaryId === beneficiaryId) ?? null;
}

export async function getMeta(key: string) {
  return (await db.meta.get(key))?.value ?? null;
}

export async function clearOfflineData() {
  await db.delete();
}
