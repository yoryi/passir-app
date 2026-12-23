export const QUESTION_TEMPLATE_HEADERS = [
  "dimension",
  "pregunta",
  "opcion_1",
  "puntaje_1",
  "opcion_2",
  "puntaje_2",
  "opcion_3",
  "puntaje_3",
  "opcion_4",
  "puntaje_4",
  "obligatoria",
];

export const DEFAULT_QUESTION_OPTIONS = [
  { label: "Nunca / No", value: "0", score: 0 },
  { label: "A veces", value: "1", score: 1 },
  { label: "Casi siempre", value: "2", score: 2 },
  { label: "Siempre / Sí", value: "3", score: 3 },
];

export type QuestionImportRow = {
  rowNumber: number;
  dimension: string;
  text: string;
  required: boolean;
  options: { label: string; value: string; score: number }[];
};

export type QuestionImportIssue = {
  rowNumber: number;
  message: string;
};

function parseRequired(value: unknown) {
  const text = String(value || "SI").trim().toUpperCase();
  if (!text || ["SI", "SÍ", "S", "TRUE", "1", "OBLIGATORIA"].includes(text)) return true;
  if (["NO", "N", "FALSE", "0", "OPCIONAL"].includes(text)) return false;
  return null;
}

function parseOptions(raw: Record<string, unknown>) {
  const options: { label: string; value: string; score: number }[] = [];
  for (let index = 1; index <= 4; index += 1) {
    const label = String(raw[`opcion_${index}`] || "").trim();
    const scoreRaw = raw[`puntaje_${index}`];
    if (!label && (scoreRaw === "" || scoreRaw === undefined || scoreRaw === null)) continue;
    const score = Number(scoreRaw);
    if (!label) return { error: `Falta el texto de opcion_${index}` };
    if (!Number.isFinite(score)) return { error: `Puntaje inválido en puntaje_${index}` };
    options.push({ label, value: String(score), score });
  }
  return { options: options.length ? options : DEFAULT_QUESTION_OPTIONS };
}

export function validateQuestionRows(rows: Record<string, unknown>[]) {
  const valid: QuestionImportRow[] = [];
  const errors: QuestionImportIssue[] = [];

  rows.forEach((raw, index) => {
    const rowNumber = index + 2;
    const dimension = String(raw.dimension || "").trim();
    const text = String(raw.pregunta || "").trim();
    const required = parseRequired(raw.obligatoria);
    const parsedOptions = parseOptions(raw);
    const problems: string[] = [];

    if (!dimension) problems.push("Falta dimensión");
    if (!text) problems.push("Falta pregunta");
    if (required === null) problems.push("Obligatoria debe ser SI o NO");
    if ("error" in parsedOptions && parsedOptions.error) problems.push(parsedOptions.error);

    if (problems.length) {
      errors.push({ rowNumber, message: problems.join(". ") });
      return;
    }

    valid.push({
      rowNumber,
      dimension,
      text,
      required: required === true,
      options: parsedOptions.options ?? DEFAULT_QUESTION_OPTIONS,
    });
  });

  return { valid, errors };
}
