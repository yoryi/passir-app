export type PsychologistWorkspace =
  | {
      kind: "institution";
      institutionId: string;
      label: string;
      detail: string;
    }
  | {
      kind: "vereda";
      vereda: string;
      label: string;
      detail: string;
    };

const STORAGE_KEY = "passir_psicologo_workspace";
export const WORKSPACE_EVENT = "passir-workspace";

export function readWorkspace(): PsychologistWorkspace | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PsychologistWorkspace;
    if (parsed?.kind === "institution" && parsed.institutionId && parsed.label) return parsed;
    if (parsed?.kind === "vereda" && parsed.vereda && parsed.label) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveWorkspace(workspace: PsychologistWorkspace) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  window.dispatchEvent(new Event(WORKSPACE_EVENT));
}

export function workspaceQuery(workspace: PsychologistWorkspace | null) {
  const params = new URLSearchParams();
  if (!workspace) return params;
  if (workspace.kind === "institution") params.set("institutionId", workspace.institutionId);
  if (workspace.kind === "vereda") params.set("vereda", workspace.vereda);
  return params;
}
