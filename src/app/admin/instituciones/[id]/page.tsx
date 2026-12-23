"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ClipboardCheck, ClipboardX, Users } from "lucide-react";
import { BackButton } from "@/components/BackButton";
import { CoverageMeter, DonutChart } from "@/components/ReportCharts";
import {
  CATEGORY_LABELS,
  CLASSIFICATION_LABELS,
  COVERAGE_KIND_LABELS,
  LOCATION_TYPE_LABELS,
  ZONE_LABELS,
} from "@/lib/constants";

type ClassificationKey = keyof typeof CLASSIFICATION_LABELS;
type CategoryKey = keyof typeof CATEGORY_LABELS;
type FilterKey = "TODOS" | "ENCUESTADOS" | "PENDIENTES";

type EvaluationInfo = {
  classification: ClassificationKey | null;
  totalScore: number | null;
  submittedAt: string | null;
  syncedAt: string | null;
};

type Person = {
  id: string;
  fullName: string;
  age: number;
  documentNumber: string;
  category: CategoryKey;
  surveyed: boolean;
  evaluation: EvaluationInfo | null;
};

type InstitutionDetail = {
  id: string;
  name: string;
  department: string;
  municipality: string;
  neighborhood: string;
  vereda: string;
  address: string;
  kind: string;
  zone: string;
  locationType: string;
  error?: string;
  beneficiaries: Person[];
  imports: { id: string; createdAt: string; fileName: string; importedRows: number }[];
};

const CLASSIFICATION_COLORS: Record<ClassificationKey, string> = {
  EN_RIESGO: "#ef4444",
  EN_PROCESO: "#f59e0b",
  EN_MEJORIA: "#10b981",
};

const CLASSIFICATION_BADGE: Record<ClassificationKey, string> = {
  EN_RIESGO: "bg-red-50 text-red-700",
  EN_PROCESO: "bg-amber-50 text-amber-700",
  EN_MEJORIA: "bg-emerald-50 text-emerald-700",
};

function formatDate(value: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("es-CO");
}

export default function InstitutionDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<InstitutionDetail | null>(null);
  const [filter, setFilter] = useState<FilterKey>("TODOS");

  useEffect(() => {
    fetch(`/api/admin/institutions/${params.id}`)
      .then((res) => res.json())
      .then(setData);
  }, [params.id]);

  const children = useMemo(
    () => (data?.beneficiaries || []).filter((item) => item.category === "NINO"),
    [data],
  );
  const surveyed = children.filter((item) => item.surveyed);
  const pending = children.filter((item) => !item.surveyed);
  const coverage = children.length ? Math.round((surveyed.length / children.length) * 100) : 0;
  const visible = filter === "ENCUESTADOS" ? surveyed : filter === "PENDIENTES" ? pending : children;
  const otherCategories = (["MADRE_CABEZA", "ADULTO_MAYOR"] as const)
    .map((category) => {
      const people = (data?.beneficiaries || []).filter((item) => item.category === category);
      return {
        category,
        total: people.length,
        surveyed: people.filter((item) => item.surveyed).length,
        pending: people.filter((item) => !item.surveyed).length,
        people,
      };
    })
    .filter((item) => item.total > 0);

  const classificationSlices = (Object.keys(CLASSIFICATION_LABELS) as ClassificationKey[]).map((key) => ({
    label: CLASSIFICATION_LABELS[key],
    value: surveyed.filter((item) => item.evaluation?.classification === key).length,
    color: CLASSIFICATION_COLORS[key],
  }));

  if (!data) return <p className="text-sm text-slate-500">Cargando reporte...</p>;
  if (data.error) return <p>{data.error}</p>;

  return (
    <div className="space-y-4">
      <BackButton href="/admin" />

      <div className="passir-card p-5">
        <h1 className="text-2xl font-semibold tracking-tight">{data.name}</h1>
        <p className="text-slate-500">
          {data.department} · {data.municipality} · {data.neighborhood || data.vereda}
        </p>
        <p className="text-sm text-slate-600">
          {COVERAGE_KIND_LABELS[data.kind] || data.kind} · {ZONE_LABELS[data.zone] || data.zone} · {LOCATION_TYPE_LABELS[data.locationType] || data.locationType}
        </p>
        {data.address ? <p className="text-sm text-slate-500">{data.address}</p> : null}
        <Link href={`/admin/instituciones/${data.id}/importar`} className="passir-btn mt-4">
          IMPORTAR EXCEL
        </Link>
      </div>

      <div>
        <h2 className="text-lg font-semibold tracking-tight">Reporte de niños</h2>
        <p className="text-sm text-slate-500">Quién ya fue encuestado y quién falta</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Kpi icon={Users} label="Niños" value={children.length} tone="blue" />
        <Kpi icon={ClipboardCheck} label="Encuestados" value={surveyed.length} tone="green" />
        <Kpi icon={ClipboardX} label="Sin encuestar" value={pending.length} tone="orange" />
      </div>

      <div className="passir-card flex items-center gap-4 p-5">
        <CoverageMeter value={coverage} />
        <div>
          <h3 className="font-semibold text-slate-900">Cobertura de encuestas</h3>
          <p className="mt-1 text-sm text-slate-500">
            {surveyed.length} de {children.length} {children.length === 1 ? "niño tiene" : "niños tienen"} una evaluación sincronizada.
          </p>
        </div>
      </div>

      {surveyed.length > 0 ? (
        <div className="passir-card p-5">
          <h3 className="mb-4 font-semibold">Clasificación de encuestados</h3>
          <DonutChart centerValue={surveyed.length} centerLabel="encuestados" slices={classificationSlices} />
        </div>
      ) : null}

      <div className="passir-card p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {(
            [
              ["TODOS", `Todos (${children.length})`],
              ["ENCUESTADOS", `Encuestados (${surveyed.length})`],
              ["PENDIENTES", `Sin encuestar (${pending.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                filter === key ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {children.length === 0 ? (
          <p className="text-sm text-slate-500">Esta institución no tiene niños registrados.</p>
        ) : visible.length === 0 ? (
          <p className="text-sm text-slate-500">No hay niños en este filtro.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((item) => (
              <PersonRow key={item.id} person={item} />
            ))}
          </div>
        )}
      </div>

      {otherCategories.map((group) => (
        <div key={group.category} className="passir-card p-4">
          <h3 className="font-semibold">{CATEGORY_LABELS[group.category]}</h3>
          <p className="mb-3 text-sm text-slate-500">
            {group.surveyed} encuestados · {group.pending} sin encuestar
          </p>
          <div className="divide-y divide-slate-100">
            {group.people.map((item) => (
              <PersonRow key={item.id} person={item} />
            ))}
          </div>
        </div>
      ))}

      <div className="passir-card p-4">
        <h3 className="font-semibold">Historial de importaciones</h3>
        {data.imports.length === 0 ? (
          <p className="text-sm text-slate-500">Sin registros</p>
        ) : (
          data.imports.map((item) => (
            <p key={item.id} className="text-sm text-slate-600">
              {new Date(item.createdAt).toLocaleString()} · {item.fileName} · {item.importedRows} importados
            </p>
          ))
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
    <div className="passir-card p-3">
      <span className={`grid h-8 w-8 place-items-center rounded-xl ${KPI_TONES[tone]}`}>
        <Icon size={15} strokeWidth={1.75} />
      </span>
      <p className="mt-2 text-xl font-semibold tracking-tight">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}

function PersonRow({ person }: { person: Person }) {
  const classification = person.evaluation?.classification;
  return (
    <div className="flex items-start justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">{person.fullName}</p>
        <p className="text-xs text-slate-500">
          {person.age} años · {person.documentNumber}
          {person.surveyed && person.evaluation?.submittedAt ? ` · ${formatDate(person.evaluation.submittedAt)}` : ""}
        </p>
      </div>
      {person.surveyed ? (
        <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-medium ${classification ? CLASSIFICATION_BADGE[classification] : "bg-blue-50 text-blue-700"}`}>
          {classification ? CLASSIFICATION_LABELS[classification] : "Encuestado"}
        </span>
      ) : (
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
          Sin encuestar
        </span>
      )}
    </div>
  );
}
