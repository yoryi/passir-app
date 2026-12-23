"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { CATEGORY_LABELS, CATEGORY_SLUGS, STATUS_LABELS } from "@/lib/constants";
import { getBeneficiaries, getEvaluationByBeneficiary, type LocalBeneficiary } from "@/lib/offline/db";

const STATUS_FILTERS = [
  { value: "TODAS", label: "Todos" },
  { value: "SIN_INICIAR", label: "Sin iniciar" },
  { value: "DRAFT", label: "Borrador" },
  { value: "COMPLETED", label: "Completada" },
  { value: "PENDING_SYNC", label: "Pendiente" },
  { value: "SYNCED", label: "Sincronizada" },
];

export default function BeneficiaryListPage() {
  const params = useParams<{ id: string; categoria: string }>();
  const category = CATEGORY_SLUGS[params.categoria];
  const [rows, setRows] = useState<(LocalBeneficiary & { surveyStatus: string; syncStatus: string })[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("TODAS");
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    async function load() {
      const beneficiaries = (await getBeneficiaries()).filter(
        (item) => item.category === category && item.institutionId === params.id,
      );
      const mapped = [];
      for (const item of beneficiaries) {
        const evaluation = await getEvaluationByBeneficiary(item.id);
        mapped.push({
          ...item,
          surveyStatus: evaluation?.status || item.latestEvaluation?.status || "SIN_INICIAR",
          syncStatus: evaluation?.status || item.latestEvaluation?.status || "SIN_INICIAR",
        });
      }
      setRows(mapped);
    }
    if (category) load();
    window.addEventListener("passir-data", load);
    return () => window.removeEventListener("passir-data", load);
  }, [category, params.id]);

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const matchesQuery = row.fullName.toLowerCase().includes(query.toLowerCase()) || row.vereda.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = status === "TODAS" || row.surveyStatus === status;
      return matchesQuery && matchesStatus;
    });
  }, [rows, query, status]);

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  if (!category) return <p>Categoría no válida.</p>;

  return (
    <div className="space-y-3">
      <BackButton href={`/digitador/institucion/${params.id}`} />
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{CATEGORY_LABELS[category]}</h1>
        </div>
        <label className="flex items-center gap-1.5 text-xs text-slate-500">
          <input
            type="checkbox"
            checked={filtered.length > 0 && selected.length === filtered.length}
            onChange={(e) => setSelected(e.target.checked ? filtered.map((row) => row.id) : [])}
          />
          Todos
        </label>
      </div>

      <input
        className="passir-input passir-input-compact text-sm"
        placeholder="Buscar por nombre o vereda"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {STATUS_FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setStatus(item.value)}
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${
              status === item.value ? "bg-blue-600 font-medium text-white" : "bg-white text-slate-500 ring-1 ring-slate-200"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <p className="px-4 py-3 text-sm text-slate-500">No hay personas con este filtro.</p>
        ) : (
          filtered.map((row, index) => (
            <div key={row.id} className={`flex items-center gap-3 px-3.5 py-2.5 ${index > 0 ? "border-t border-slate-100" : ""}`}>
              <input type="checkbox" checked={selected.includes(row.id)} onChange={() => toggle(row.id)} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{row.fullName}</p>
                <p className="truncate text-xs text-slate-500">
                  {row.age} años · {row.gender} · {row.vereda} · {STATUS_LABELS[row.surveyStatus as keyof typeof STATUS_LABELS] || "Sin iniciar"}
                </p>
              </div>
              <Link href={`/digitador/encuesta/${row.id}`} className="shrink-0 text-xs font-semibold text-blue-700">
                Encuestar
              </Link>
            </div>
          ))
        )}
      </div>

      {selected.length === 1 && (
        <Link href={`/digitador/encuesta/${selected[0]}`} className="passir-btn w-full py-2.5 text-sm">
          Continuar
        </Link>
      )}
    </div>
  );
}
