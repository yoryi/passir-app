"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { COVERAGE_KIND_LABELS, LOCATION_TYPE_LABELS, ZONE_LABELS } from "@/lib/constants";

type Institution = {
  id: string;
  name: string;
  department: string;
  municipality: string;
  vereda: string;
  neighborhood: string;
  address: string;
  kind: string;
  zone: string;
  locationType: string;
  status: string;
  _count: { beneficiaries: number };
};

export default function AdminHomePage() {
  const [rows, setRows] = useState<Institution[]>([]);

  useEffect(() => {
    fetch("/api/admin/institutions")
      .then((res) => res.json())
      .then(setRows);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Territorio</h1>
          <p className="text-sm text-slate-500">Instituciones y comunas / veredas</p>
        </div>
        <Link href="/admin/instituciones/nueva" className="passir-btn px-4 py-2.5 text-sm">
          <Plus size={16} strokeWidth={2} />
          Crear
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {rows.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Aún no hay instituciones.</p>
        ) : (
          rows.map((row, index) => (
            <Link
              key={row.id}
              href={`/admin/instituciones/${row.id}`}
              className={`flex items-center justify-between gap-3 px-4 py-3.5 ${index > 0 ? "border-t border-slate-100" : ""}`}
            >
              <div>
                <p className="font-medium text-slate-900">{row.name}</p>
                <p className="text-sm text-slate-500">
                  {COVERAGE_KIND_LABELS[row.kind] || "Institución"} · {ZONE_LABELS[row.zone] || row.zone} · {row.municipality} · {row.neighborhood || row.vereda}
                </p>
                <p className="text-xs text-slate-400">{LOCATION_TYPE_LABELS[row.locationType] || row.locationType}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {row._count.beneficiaries} {row._count.beneficiaries === 1 ? "persona" : "personas"}
                </p>
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
