import { getEvaluations, saveEvaluation, type LocalEvaluation } from "./db";

let downloadInFlight: Promise<unknown> | null = null;

export function refreshFieldData() {
  if (!downloadInFlight) {
    downloadInFlight = (async () => {
      const data = await downloadFieldData();
      const { saveBootstrap } = await import("./db");
      await saveBootstrap(data);
      window.dispatchEvent(new Event("passir-data"));
    })().finally(() => {
      downloadInFlight = null;
    });
  }
  return downloadInFlight;
}

export async function downloadFieldData() {
  const response = await fetch("/api/digitador/bootstrap");
  if (!response.ok) throw new Error("No se pudo descargar la población");
  return response.json();
}

export async function syncEvaluations(clientUuids?: string[]) {
  const all = await getEvaluations();
  const selected = all.filter((item) => {
    const sendable = item.status === "COMPLETED" || item.status === "PENDING_SYNC" || item.status === "SYNC_ERROR";
    return sendable && (!clientUuids || clientUuids.includes(item.clientUuid));
  });

  if (!selected.length) return { results: [] as { clientUuid: string; ok: boolean; error?: string }[] };

  if (!navigator.onLine) {
    for (const item of selected) {
      await saveEvaluation({ ...item, status: "PENDING_SYNC", updatedAt: new Date().toISOString() });
    }
    return {
      results: selected.map((item) => ({
        clientUuid: item.clientUuid,
        ok: false,
        error: "Sin conexión. Quedó pendiente.",
      })),
    };
  }

  for (const item of selected) {
    await saveEvaluation({ ...item, status: "SYNCING", updatedAt: new Date().toISOString() });
  }

  const payload = JSON.stringify({
    items: selected.map((item) => ({
      clientUuid: item.clientUuid,
      beneficiaryId: item.beneficiaryId,
      questionnaireVersionId: item.questionnaireVersionId,
      answers: item.answers,
      completed: true,
    })),
  });

  try {
    const response = await fetch("/api/digitador/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
    });
    if (!response.ok) throw new Error("El servidor no confirmó el envío");
    const data = (await response.json()) as {
      results: { clientUuid: string; ok: boolean; error?: string; locked?: boolean; updateCount?: number; status?: string }[];
    };

    for (const result of data.results) {
      const current = selected.find((item) => item.clientUuid === result.clientUuid);
      if (!current) continue;
      const next: LocalEvaluation = {
        ...current,
        status: result.ok ? "SYNCED" : "SYNC_ERROR",
        locked: result.locked ?? current.locked,
        updateCount: result.updateCount ?? current.updateCount,
        lastError: result.ok ? undefined : result.error,
        updatedAt: new Date().toISOString(),
      };
      await saveEvaluation(next);
    }
    return data;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error de red";
    for (const item of selected) {
      await saveEvaluation({
        ...item,
        status: navigator.onLine ? "SYNC_ERROR" : "PENDING_SYNC",
        lastError: message,
        updatedAt: new Date().toISOString(),
      });
    }
    return { results: selected.map((item) => ({ clientUuid: item.clientUuid, ok: false, error: message })) };
  }
}
