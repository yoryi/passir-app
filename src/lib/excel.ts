import * as XLSX from "xlsx";
import type { BeneficiaryCategory, Gender } from "@prisma/client";

export const TEMPLATE_HEADERS = [
  "tipo_documento",
  "numero_documento",
  "nombre_completo",
  "edad",
  "genero",
  "vereda",
  "institucion_educativa",
];

export type ImportRow = {
  rowNumber: number;
  documentType: string;
  documentNumber: string;
  fullName: string;
  age: number;
  gender: Gender;
  vereda: string;
  educationalInstitution: string | null;
};

export type ImportIssue = {
  rowNumber: number;
  message: string;
  raw: Record<string, unknown>;
};

function parseGender(value: unknown): Gender | null {
  const text = String(value || "").trim().toUpperCase();
  if (["F", "FEMENINO", "MUJER", "NIÑA", "NINA"].includes(text)) return "FEMENINO";
  if (["M", "MASCULINO", "HOMBRE", "NIÑO", "NINO"].includes(text)) return "MASCULINO";
  if (["OTRO", "O"].includes(text)) return "OTRO";
  return null;
}

export function workbookFromRows(
  rows: Record<string, unknown>[],
  sheetName = "plantilla",
  headers: string[] = TEMPLATE_HEADERS,
) {
  const worksheet = XLSX.utils.json_to_sheet(rows, { header: headers });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export function parseWorkbook(buffer: Buffer) {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
}

export function validateRows(rows: Record<string, unknown>[], category: BeneficiaryCategory) {
  const valid: ImportRow[] = [];
  const errors: ImportIssue[] = [];
  const seen = new Set<string>();

  rows.forEach((raw, index) => {
    const rowNumber = index + 2;
    const documentNumber = String(raw.numero_documento || "").trim();
    const fullName = String(raw.nombre_completo || "").trim();
    const age = Number(raw.edad);
    const gender = parseGender(raw.genero);
    const vereda = String(raw.vereda || "").trim();
    const documentType = String(raw.tipo_documento || "CC").trim() || "CC";
    const educationalInstitution = String(raw.institucion_educativa || "").trim() || null;

    const problems: string[] = [];
    if (!documentNumber) problems.push("Falta número de documento");
    if (!fullName) problems.push("Falta nombre completo");
    if (!Number.isFinite(age) || age <= 0) problems.push("Edad inválida");
    if (!gender) problems.push("Género inválido");
    if (!vereda) problems.push("Falta vereda");
    if (category === "NINO" && age > 17) problems.push("La categoría niños admite hasta 17 años");
    if (category === "ADULTO_MAYOR" && age < 60) problems.push("Adulto mayor debe tener 60 años o más");
    if (documentNumber && seen.has(documentNumber)) problems.push("Documento duplicado en el archivo");
    if (documentNumber) seen.add(documentNumber);

    if (problems.length) {
      errors.push({ rowNumber, message: problems.join(". "), raw });
      return;
    }

    valid.push({
      rowNumber,
      documentType,
      documentNumber,
      fullName,
      age,
      gender: gender!,
      vereda,
      educationalInstitution,
    });
  });

  return { valid, errors };
}
