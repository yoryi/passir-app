"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Users } from "lucide-react";
import { DonutChart, StackedBar } from "@/components/ReportCharts";
import { CATEGORY_LABELS, CLASSIFICATION_LABELS } from "@/lib/constants";
import { readWorkspace, workspaceQuery, WORKSPACE_EVENT, type PsychologistWorkspace } from "@/lib/psicologo-workspace";

type ClassificationKey = "EN_RIESGO" | "EN_PROCESO" | "EN_MEJORIA";
type CategoryKey = keyof typeof CATEGORY_LABELS;

type DashboardRow = {
  id: string;
  fullName: string;
  age: number;
  category: CategoryKey;
  municipality: string;
  vereda: string;
  institutionName: string;
  classification: ClassificationKey | null;
  evaluatedAt: string | null;
  score: number | null;
};

type Summary = {
  total: number;
  evaluated: number;
  pending: number;
  classifications: Record<ClassificationKey, number>;
  byCategory: {
    category: CategoryKey;
    total: number;
    pending: number;
    EN_RIESGO: number;
    EN_PROCESO: number;
    EN_MEJORIA: number;
  }[];
};

const CLASSIFICATION_META: Record<
  ClassificationKey,
  { hint: string; color: string; bg: string; text: string; icon: typeof AlertTriangle }
> = {
  EN_RIESGO: {
    hint: "Riesgo alto",
    color: "#ef4444",
    bg: "bg-red-50",
    text: "text-red-700",
    icon: AlertTriangle,
  },
  EN_PROCESO: {
    hint: "Riesgo moderado",
    color: "#f59e0b",
    bg: "bg-amber-50",
    text: "text-amber-700",
    icon: Clock3,
  },
  EN_MEJORIA: {
    hint: "Riesgo bajo",
    color: "#10b981",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    icon: CheckCircle2,
  },
};

const EMPTY_SUMMARY: Summary = {
  total: 0,
  evaluated: 0,
  pending: 0,
  classifications: { EN_RIESGO: 0, EN_PROCESO: 0, EN_MEJORIA: 0 },
  byCategory: [],
};

export default function PsychologistHomePage() {
  const [workspace, setWorkspace] = useState<PsychologistWorkspace | null>(null);
  const [filters, setFilters] = useState({
    category: "",
    classification: "",
    from: "",
    to: "",
  });
  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  async function load(nextFilters = filters, currentWorkspace = workspace) {
    if (!currentWorkspace) {
      setLoading(false);
      setReady(false);
      return;
    }
    setLoading(true);
    const params = workspaceQuery(currentWorkspace);
    Object.entries(nextFilters).forEach(([key, value]) => value && params.set(key, value));
    const response = await fetch(`/api/psicologo/dashboard?${params.toString()}`);
    const data = await response.json();
    setRows(data.rows || []);
    setSummary(data.summary || EMPTY_SUMMARY);
    setLoading(false);
    setReady(true);
  }

  useEffect(() => {
    const current = readWorkspace();
    setWorkspace(current);
    load(filters, current);

    function sync() {
      const next = readWorkspace();
      setWorkspace(next);
      load(filtersRef.current, next);
    }
    window.addEventListener(WORKSPACE_EVENT, sync);
    return () => window.removeEventListener(WORKSPACE_EVENT, sync);
  }, []);

  function updateFilter(key: keyof typeof filters, value: string) {
    const next = { ...filters, [key]: value };
    setFilters(next);
    load(next);
  }

  function toggleClassification(value: string) {
    updateFilter("classification", filters.classification === value ? "" : value);
  }

  function clearFilters() {
    const next = { category: "", classification: "", from: "", to: "" };
    setFilters(next);
    load(next);
  }

  const hasFilters = Boolean(filters.category || filters.classification || filters.from || filters.to);

  const children = summary.byCategory.find((item) => item.category === "NINO");
  const donutSlices = useMemo(
    () => [
      { label: "Riesgo alto", value: summary.classifications.EN_RIESGO, color: CLASSIFICATION_META.EN_RIESGO.color },
      { label: "Riesgo moderado", value: summary.classifications.EN_PROCESO, color: CLASSIFICATION_META.EN_PROCESO.color },
      { label: "Riesgo bajo", value: summary.classifications.EN_MEJORIA, color: CLASSIFICATION_META.EN_MEJORIA.color },
      { label: "Sin evaluación", value: summary.pending, color: "#94a3b8" },
    ],
    [summary],
  );

  if (!workspace) {
    return <p className="text-sm text-slate-500">Elige una institución o vereda para ver la clasificación.</p>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Clasificación</h1>
        <p className="text-sm text-slate-500">Panorama de quién necesita atención y cómo va el acompañamiento</p>
      </div>

      {!ready ? (
        <p className="text-sm text-slate-500">Cargando clasificación...</p>
      ) : (
      <>
      <div className="grid grid-cols-2 gap-3">
        {(Object.keys(CLASSIFICATION_META) as ClassificationKey[]).map((key) => {
          const meta = CLASSIFICATION_META[key];
          const Icon = meta.icon;
          const active = filters.classification === key;
          const count = summary.classifications[key];
          const percent = summary.total ? Math.round((count / summary.total) * 100) : 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => toggleClassification(key)}
              className={`passir-card p-4 text-left ${active ? "ring-2 ring-blue-500" : ""}`}
            >
              <div className={`mb-3 inline-flex rounded-full p-2 ${meta.bg} ${meta.text}`}>
                <Icon size={16} />
              </div>
              <p className="text-2xl font-semibold tracking-tight">{count}</p>
              <p className="text-sm font-medium text-slate-800">{CLASSIFICATION_LABELS[key]}</p>
              <p className="text-xs text-slate-500">{meta.hint} · {percent}%</p>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => toggleClassification("SIN_EVALUACION")}
          className={`passir-card p-4 text-left ${filters.classification === "SIN_EVALUACION" ? "ring-2 ring-blue-500" : ""}`}
        >
          <div className="mb-3 inline-flex rounded-full bg-slate-100 p-2 text-slate-600">
            <Users size={16} />
          </div>
          <p className="text-2xl font-semibold tracking-tight">{summary.pending}</p>
          <p className="text-sm font-medium text-slate-800">Sin evaluación</p>
          <p className="text-xs text-slate-500">Aún no hay resultado sincronizado</p>
        </button>
      </div>

      <div className="passir-card p-5">
        <h2 className="mb-1 font-semibold">Distribución actual</h2>
        <p className="mb-4 text-sm text-slate-500">
          {summary.evaluated} de {summary.total} {summary.total === 1 ? "persona tiene" : "personas tienen"} clasificación.
        </p>
        <DonutChart centerValue={summary.total} centerLabel="personas" slices={donutSlices} />
      </div>

      {children && children.total > 0 && (
        <div className="passir-card p-5">
          <h2 className="mb-1 font-semibold">Niños por estado</h2>
          <p className="mb-4 text-sm text-slate-500">
            {children.EN_RIESGO} en riesgo alto, {children.EN_PROCESO} en riesgo moderado y {children.EN_MEJORIA} en riesgo bajo.
          </p>
          <div className="mb-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-red-50 px-2 py-3">
              <p className="text-lg font-semibold text-red-700">{children.EN_RIESGO}</p>
              <p className="text-[11px] text-red-600">Riesgo alto</p>
            </div>
            <div className="rounded-2xl bg-amber-50 px-2 py-3">
              <p className="text-lg font-semibold text-amber-700">{children.EN_PROCESO}</p>
              <p className="text-[11px] text-amber-600">Moderado</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 px-2 py-3">
              <p className="text-lg font-semibold text-emerald-700">{children.EN_MEJORIA}</p>
              <p className="text-[11px] text-emerald-600">Riesgo bajo</p>
            </div>
          </div>
          <StackedBar
            segments={[
              { label: "Riesgo alto", value: children.EN_RIESGO, color: CLASSIFICATION_META.EN_RIESGO.color },
              { label: "Riesgo moderado", value: children.EN_PROCESO, color: CLASSIFICATION_META.EN_PROCESO.color },
              { label: "Riesgo bajo", value: children.EN_MEJORIA, color: CLASSIFICATION_META.EN_MEJORIA.color },
              { label: "Sin evaluación", value: children.pending, color: "#94a3b8" },
            ]}
          />
        </div>
      )}

      <div className="passir-card p-5">
        <h2 className="mb-4 font-semibold">Cómo va cada grupo</h2>
        <div className="space-y-4">
          {summary.byCategory
            .filter((item) => item.total > 0)
            .map((item) => (
              <div key={item.category}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium text-slate-800">{CATEGORY_LABELS[item.category]}</span>
                  <span className="text-slate-500">{item.total} personas</span>
                </div>
                <StackedBar
                  segments={[
                    { label: "Riesgo alto", value: item.EN_RIESGO, color: CLASSIFICATION_META.EN_RIESGO.color },
                    { label: "Riesgo moderado", value: item.EN_PROCESO, color: CLASSIFICATION_META.EN_PROCESO.color },
                    { label: "Riesgo bajo", value: item.EN_MEJORIA, color: CLASSIFICATION_META.EN_MEJORIA.color },
                    { label: "Sin evaluación", value: item.pending, color: "#94a3b8" },
                  ]}
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  {item.EN_RIESGO} alto · {item.EN_PROCESO} moderado · {item.EN_MEJORIA} bajo · {item.pending} sin evaluación
                </p>
              </div>
            ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <select
          className={`h-8 rounded-full border px-3 text-xs outline-none ${filters.category ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600"}`}
          value={filters.category}
          onChange={(e) => updateFilter("category", e.target.value)}
        >
          <option value="">Categoría</option>
          <option value="NINO">Niños</option>
          <option value="MADRE_CABEZA">Madres</option>
          <option value="ADULTO_MAYOR">Adultos mayores</option>
        </select>
        <select
          className={`h-8 rounded-full border px-3 text-xs outline-none ${filters.classification ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600"}`}
          value={filters.classification}
          onChange={(e) => updateFilter("classification", e.target.value)}
        >
          <option value="">Estado</option>
          <option value="EN_RIESGO">Riesgo alto</option>
          <option value="EN_PROCESO">Riesgo moderado</option>
          <option value="EN_MEJORIA">Riesgo bajo</option>
          <option value="SIN_EVALUACION">Sin evaluación</option>
        </select>
        <input
          className={`h-8 rounded-full border px-2.5 text-xs outline-none ${filters.from ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600"}`}
          type="date"
          value={filters.from}
          onChange={(e) => updateFilter("from", e.target.value)}
          aria-label="Desde"
        />
        <input
          className={`h-8 rounded-full border px-2.5 text-xs outline-none ${filters.to ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600"}`}
          type="date"
          value={filters.to}
          onChange={(e) => updateFilter("to", e.target.value)}
          aria-label="Hasta"
        />
        {hasFilters && (
          <button type="button" className="h-8 px-2 text-xs font-medium text-slate-500" onClick={clearFilters}>
            Limpiar
          </button>
        )}
      </div>

      <div>
        <h2 className="mb-2 font-semibold">Personas</h2>
        {loading && <p className="text-sm text-slate-500">Cargando clasificación...</p>}
        {!loading && rows.length === 0 && <p className="text-sm text-slate-500">No hay resultados con los filtros actuales.</p>}
        <div className="space-y-2">
          {rows.map((row) => {
            const meta = row.classification ? CLASSIFICATION_META[row.classification] : null;
            return (
              <Link key={row.id} href={`/psicologo/beneficiarios/${row.id}`} className="passir-card flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-semibold">{row.fullName}</p>
                  <p className="truncate text-sm text-slate-500">
                    {CATEGORY_LABELS[row.category]} · {row.age} años · {row.institutionName} · {row.vereda}
                  </p>
                </div>
                <span className={`badge shrink-0 ${meta ? `${meta.bg} ${meta.text}` : "bg-slate-100 text-slate-600"}`}>
                  {row.classification ? CLASSIFICATION_LABELS[row.classification] : "Sin evaluación"}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
