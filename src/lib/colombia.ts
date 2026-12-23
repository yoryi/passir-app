import colombia from "@/data/colombia.json";

export type ColombiaMunicipality = {
  code: string;
  name: string;
};

export type ColombiaDepartment = {
  code: string;
  name: string;
  municipalities: ColombiaMunicipality[];
};

export const COLOMBIA_DEPARTMENTS = colombia.departments as ColombiaDepartment[];

export function foldPlaceName(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es-CO")
    .trim();
}

export function findDepartment(name: string) {
  const needle = foldPlaceName(name);
  return COLOMBIA_DEPARTMENTS.find((department) => foldPlaceName(department.name) === needle);
}

export function municipalitiesFor(departmentName: string) {
  return findDepartment(departmentName)?.municipalities ?? [];
}

export function findMunicipality(departmentName: string, municipalityName: string) {
  const needle = foldPlaceName(municipalityName);
  return municipalitiesFor(departmentName).find((municipality) => foldPlaceName(municipality.name) === needle);
}

export function isValidLocation(departmentName: string, municipalityName: string) {
  return Boolean(findDepartment(departmentName) && findMunicipality(departmentName, municipalityName));
}
