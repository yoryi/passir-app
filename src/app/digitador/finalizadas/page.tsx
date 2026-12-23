"use client";

import { useEffect, useState } from "react";
import { STATUS_LABELS } from "@/lib/constants";
import { getEvaluations, type LocalEvaluation } from "@/lib/offline/db";
import { syncEvaluations } from "@/lib/offline/sync";

export default function CompletedSurveysPage() {
  const [rows, setRows] = useState<LocalEvaluation[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function load() {
    const all = await getEvaluations();
    setRows(all.filter((item) => item.status !== "DRAFT"));
  }

  useEffect(() => {
    load();
  }, []);

  async function send() {
    if (!selected.length) return;
    const confirmed = window.confirm(`Vas a enviar ${selected.length} encuesta(s). ¿Confirmas?`);
    if (!confirmed) return;
    setSending(true);
    const result = await syncEvaluations(selected);
    const ok = result.results.filter((item) => item.ok).length;
    const fail = result.results.length - ok;
    setMessage(`Confirmadas: ${ok}. Pendientes o con error: ${fail}.`);
    setSelected([]);
    setSending(false);
    await load();
  }

  const pending = rows.filter((row) => row.status !== "SYNCED" && !row.locked).length;

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Encuestas</h1>
          <p className="text-sm text-slate-500">
            {rows.length === 0 ? "Aún no hay encuestas finalizadas" : `${pending} por enviar · ${rows.length} en total`}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            className="rounded-full border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600"
            onClick={async () => {
              await syncEvaluations();
              await load();
              setMessage("Cola sincronizada.");
            }}
          >
            Sincronizar
          </button>
          <button className="passir-btn px-3.5 py-2 text-sm" onClick={send} disabled={!selected.length || sending}>
            {sending ? "Enviando..." : "Enviar"}
          </button>
        </div>
      </div>

      {message && <p className="text-sm text-slate-600">{message}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {rows.length === 0 ? (
          <p className="px-4 py-3 text-sm text-slate-500">Cuando completes una encuesta, aparecerá aquí para enviarla.</p>
        ) : (
          rows.map((row, index) => {
            const disabled = row.status === "SYNCED" || row.locked;
            return (
              <label
                key={row.clientUuid}
                className={`flex items-center gap-3 px-4 py-2.5 ${index > 0 ? "border-t border-slate-100" : ""} ${disabled ? "opacity-70" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(row.clientUuid)}
                  disabled={disabled}
                  onChange={() =>
                    setSelected((current) =>
                      current.includes(row.clientUuid) ? current.filter((item) => item !== row.clientUuid) : [...current, row.clientUuid],
                    )
                  }
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{row.beneficiaryName}</p>
                  <p className="truncate text-xs text-slate-500">
                    {STATUS_LABELS[row.status]}
                    {row.lastError ? ` · ${row.lastError}` : ""}
                  </p>
                </div>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
}
