"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/constants";

export default function QuestionnairesPage() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/admin/questionnaires").then((res) => res.json()).then(setRows);
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Cuestionarios</h1>
        <p className="text-sm text-slate-500">Importa el Excel para actualizar las preguntas.</p>
      </div>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.id} className="passir-card flex items-center justify-between gap-3 p-4">
            <Link href={`/admin/cuestionarios/${row.id}`} className="min-w-0 flex-1">
              <p className="font-semibold">{row.name}</p>
              <p className="text-sm text-slate-500">{CATEGORY_LABELS[row.category as keyof typeof CATEGORY_LABELS]}</p>
            </Link>
            <Link href={`/admin/cuestionarios/${row.id}`} className="passir-btn px-3 py-2 text-sm">
              <Upload size={15} strokeWidth={2} />
              Importar
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
