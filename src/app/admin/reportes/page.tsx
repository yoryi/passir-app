"use client";

import { useEffect, useState } from "react";
import { Building2, ClipboardCheck, MapPinned, Users } from "lucide-react";
import { BarList, CoverageMeter, DonutChart } from "@/components/ReportCharts";
import { CATEGORY_LABELS, CLASSIFICATION_LABELS, STATUS_LABELS } from "@/lib/constants";

const CATEGORY_COLORS = {
  NINO: "#0075dc",
  MADRE_CABEZA: "#ff7f00",
  ADULTO_MAYOR: "#00a000",
};

const CLASSIFICATION_COLORS = {
  EN_RIESGO: "#ef4444",
  EN_PROCESO: "#f59e0b",
  EN_MEJORIA: "#10b981",
};

const ACTION_LABELS: Record<string, string> = {
  CREATE: "Creó",
  UPDATE: "Actualizó",
  IMPORT: "Importó",
  PUBLISH: "Publicó",
  ASSIGN: "Asignó",
  UNASSIGN: "Quitó asignación",
  SYNC_EVALUATION: "Sincronizó encuesta",
  UPDATE_EVALUATION: "Actualizó encuesta",
  SEED: "Carga inicial",
};

const ENTITY_LABELS: Record<string, string> = {
  User: "Usuario",
  Institution: "Institución",
  TerritoryAssignment: "Asignación",
  QuestionnaireVersion: "Cuestionario",
  Activity: "Actividad",
  ImportJob: "Importación",
  Evaluation: "Evaluación",
  SYSTEM: "Sistema",
};

type ReportData = {
  totals: {
    institutions: number;
    beneficiaries: number;
    surveyed: number;
    pending: number;
    coverage: number;
  };
  beneficiaries: { category: keyof typeof CATEGORY_LABELS; count: number; surveyed: number }[];
  evaluations: { classification: keyof typeof CLASSIFICATION_LABELS; count: number }[];
  byMunicipality: { municipality: string; count: number }[];
  byInstitution: { id: string; name: string; municipality: string; count: number }[];
  evaluationStatus: { status: keyof typeof STATUS_LABELS; count: number }[];
  audits: { id: string; createdAt: string; action: string; entity: string; user?: { fullName: string } | null }[];
};

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);

  useEffect(() => {
    fetch("/api/admin/reports")
      .then((res) => res.json())
      .then(setData);
  }, []);

  if (!data) return <p className="text-sm text-slate-500">Cargando reportes...</p>;
  if (!data.totals) return <p className="text-sm text-red-600">No se pudieron cargar los reportes.</p>;

  const classified = data.evaluations.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reportes</h1>
        <p className="text-sm text-slate-500">Cobertura, población y resultados sincronizados</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Kpi icon={Building2} label="Instituciones" value={data.totals.institutions} tone="blue" />
        <Kpi icon={Users} label="Población" value={data.totals.beneficiaries} tone="green" />
        <Kpi icon={ClipboardCheck} label="Encuestados" value={data.totals.surveyed} tone="green" />
        <Kpi icon={MapPinned} label="Pendientes" value={data.totals.pending} tone="orange" />
      </div>

      <div className="passir-card flex items-center gap-4 p-5">
        <CoverageMeter value={data.totals.coverage} />
        <div>
          <h2 className="font-semibold text-slate-900">Cobertura de encuestas</h2>
          <p className="mt-1 text-sm text-slate-500">
            {data.totals.surveyed} de {data.totals.beneficiaries} {data.totals.beneficiaries === 1 ? "persona tiene" : "personas tienen"} una evaluación sincronizada.
          </p>
        </div>
      </div>

      <div className="passir-card p-5">
        <h2 className="mb-4 font-semibold">Población por categoría</h2>
        <DonutChart
          centerValue={data.totals.beneficiaries}
          centerLabel="personas"
          slices={data.beneficiaries.map((item) => ({
            label: CATEGORY_LABELS[item.category],
            value: item.count,
            color: CATEGORY_COLORS[item.category],
          }))}
        />
      </div>

      <div className="passir-card p-5">
        <h2 className="mb-4 font-semibold">Clasificaciones sincronizadas</h2>
        <DonutChart
          centerValue={classified}
          centerLabel="evaluadas"
          slices={data.evaluations.map((item) => ({
            label: CLASSIFICATION_LABELS[item.classification],
            value: item.count,
            color: CLASSIFICATION_COLORS[item.classification],
          }))}
        />
      </div>

      <div className="passir-card p-5">
        <h2 className="mb-4 font-semibold">Avance por categoría</h2>
        <BarList
          items={data.beneficiaries.map((item) => ({
            label: CATEGORY_LABELS[item.category],
            value: item.surveyed,
            hint: `de ${item.count}`,
            max: item.count,
          }))}
        />
      </div>

      <div className="passir-card p-5">
        <h2 className="mb-4 font-semibold">Población por municipio</h2>
        <BarList
          color="#00a000"
          items={data.byMunicipality.map((item) => ({
            label: item.municipality,
            value: item.count,
          }))}
        />
      </div>

      <div className="passir-card p-5">
        <h2 className="mb-4 font-semibold">Población por institución</h2>
        <BarList
          color="#ff7f00"
          items={data.byInstitution.map((item) => ({
            label: item.name,
            value: item.count,
            hint: item.municipality,
          }))}
        />
      </div>

      {data.evaluationStatus.length > 0 && (
        <div className="passir-card p-5">
          <h2 className="mb-4 font-semibold">Estado de las encuestas</h2>
          <BarList
            color="#10b981"
            items={data.evaluationStatus.map((item) => ({
              label: STATUS_LABELS[item.status] || item.status,
              value: item.count,
            }))}
          />
        </div>
      )}

      <div className="passir-card p-5">
        <h2 className="mb-3 font-semibold">Auditoría reciente</h2>
        {data.audits.length === 0 ? (
          <p className="text-sm text-slate-500">Sin registros</p>
        ) : (
          <div className="space-y-3">
            {data.audits.map((item) => (
              <div key={item.id} className="border-t border-slate-100 pt-3 first:border-t-0 first:pt-0">
                <p className="text-sm font-medium text-slate-800">
                  {ACTION_LABELS[item.action] || item.action} · {ENTITY_LABELS[item.entity] || item.entity}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(item.createdAt).toLocaleString()} · {item.user?.fullName || "sistema"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const KPI_TONES = {
  blue: "bg-blue-50 text-blue-700",
  green: "bg-emerald-50 text-emerald-700",
  orange: "bg-orange-50 text-orange-700",
} as const;

function Kpi({
  icon: Icon,
  label,
  value,
  tone = "blue",
}: {
  icon: typeof Users;
  label: string;
  value: number;
  tone?: keyof typeof KPI_TONES;
}) {
  return (
    <div className="passir-card p-4">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${KPI_TONES[tone]}`}>
        <Icon size={16} strokeWidth={1.75} />
      </span>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}
