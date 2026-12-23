"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import {
  readWorkspace,
  saveWorkspace,
  WORKSPACE_EVENT,
  type PsychologistWorkspace,
} from "@/lib/psicologo-workspace";

type InstitutionOption = {
  id: string;
  name: string;
  municipality: string;
  vereda: string;
  people: number;
};

type VeredaOption = {
  vereda: string;
  municipalities: string[];
  people: number;
};

export function PsychologistWorkspaceBar() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"institution" | "vereda">("institution");
  const [query, setQuery] = useState("");
  const [institutions, setInstitutions] = useState<InstitutionOption[]>([]);
  const [veredas, setVeredas] = useState<VeredaOption[]>([]);
  const [workspace, setWorkspace] = useState<PsychologistWorkspace | null>(null);

  useEffect(() => {
    const current = readWorkspace();
    setWorkspace(current);
    if (current) setMode(current.kind);
    if (!current) setOpen(true);

    fetch("/api/psicologo/workspace")
      .then((response) => response.json())
      .then((data) => {
        setInstitutions(data.institutions || []);
        setVeredas(data.veredas || []);
      });

    function sync() {
      const next = readWorkspace();
      setWorkspace(next);
      if (next) setMode(next.kind);
    }
    window.addEventListener(WORKSPACE_EVENT, sync);
    return () => window.removeEventListener(WORKSPACE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && workspace) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, workspace]);

  const filteredInstitutions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return institutions;
    return institutions.filter((item) =>
      `${item.name} ${item.municipality} ${item.vereda}`.toLowerCase().includes(needle),
    );
  }, [institutions, query]);

  const filteredVeredas = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return veredas;
    return veredas.filter((item) => `${item.vereda} ${item.municipalities.join(" ")}`.toLowerCase().includes(needle));
  }, [veredas, query]);

  function choose(next: PsychologistWorkspace) {
    saveWorkspace(next);
    setWorkspace(next);
    setMode(next.kind);
    setQuery("");
    setOpen(false);
  }

  function openModal() {
    setMode(workspace?.kind || "institution");
    setQuery("");
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="mb-4 flex h-9 w-full items-center justify-between gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-left"
      >
        <span className="min-w-0 truncate text-sm text-slate-800">
          {workspace ? workspace.label : "Elegir institución o vereda"}
          {workspace && <span className="text-slate-400"> · {workspace.detail}</span>}
        </span>
        <ChevronDown size={15} className="shrink-0 text-slate-400" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
          onClick={() => workspace && setOpen(false)}
        >
          <div
            className="flex max-h-[80vh] w-full max-w-md flex-col rounded-3xl bg-white p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Elegir lugar</h2>
                <p className="text-sm text-slate-500">Institución o vereda de trabajo</p>
              </div>
              {workspace && (
                <button type="button" className="text-sm text-slate-400" onClick={() => setOpen(false)}>
                  Cerrar
                </button>
              )}
            </div>

            <div className="mb-3 inline-flex self-start rounded-full bg-slate-100 p-0.5 text-sm">
              <button
                type="button"
                onClick={() => {
                  setMode("institution");
                  setQuery("");
                }}
                className={`rounded-full px-3 py-1 ${mode === "institution" ? "bg-white font-medium text-slate-800 shadow-sm" : "text-slate-500"}`}
              >
                Institución
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("vereda");
                  setQuery("");
                }}
                className={`rounded-full px-3 py-1 ${mode === "vereda" ? "bg-white font-medium text-slate-800 shadow-sm" : "text-slate-500"}`}
              >
                Vereda
              </button>
            </div>

            <label className="mb-3 flex items-center gap-2 rounded-2xl border border-slate-200 px-3 py-2">
              <Search size={15} className="text-slate-400" />
              <input
                className="w-full bg-transparent text-sm outline-none"
                placeholder={mode === "institution" ? "Buscar institución" : "Buscar vereda"}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>

            <div className="min-h-0 flex-1 overflow-auto">
              {mode === "institution" ? (
                filteredInstitutions.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">Sin coincidencias</p>
                ) : (
                  filteredInstitutions.map((item) => {
                    const selected = workspace?.kind === "institution" && workspace.institutionId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          choose({
                            kind: "institution",
                            institutionId: item.id,
                            label: item.name,
                            detail: `${item.municipality} · ${item.vereda}`,
                          })
                        }
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left ${
                          selected ? "bg-blue-50" : "hover:bg-slate-50"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-900">{item.name}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {item.municipality} · {item.vereda} · {item.people} {item.people === 1 ? "persona" : "personas"}
                          </span>
                        </span>
                        {selected && <Check size={16} className="shrink-0 text-blue-700" />}
                      </button>
                    );
                  })
                )
              ) : filteredVeredas.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">Sin coincidencias</p>
              ) : (
                filteredVeredas.map((item) => {
                  const selected = workspace?.kind === "vereda" && workspace.vereda === item.vereda;
                  return (
                    <button
                      key={item.vereda}
                      type="button"
                      onClick={() =>
                        choose({
                          kind: "vereda",
                          vereda: item.vereda,
                          label: item.vereda,
                          detail: item.municipalities.join(" · "),
                        })
                      }
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left ${
                        selected ? "bg-blue-50" : "hover:bg-slate-50"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-slate-900">{item.vereda}</span>
                        <span className="block truncate text-xs text-slate-500">
                          {item.municipalities.join(" · ")} · {item.people} {item.people === 1 ? "persona" : "personas"}
                        </span>
                      </span>
                      {selected && <Check size={16} className="shrink-0 text-blue-700" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
