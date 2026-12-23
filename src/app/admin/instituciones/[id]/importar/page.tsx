"use client";

import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { Baby, Download, FileSpreadsheet, HeartHandshake, Upload, Users } from "lucide-react";
import { BackButton } from "@/components/BackButton";

const CATEGORIES = [
  { value: "NINO", title: "Niños", note: "Hasta 17", icon: Baby },
  { value: "MADRE_CABEZA", title: "Madres", note: "Cabeza de hogar", icon: Users },
  { value: "ADULTO_MAYOR", title: "Adultos", note: "60 años o más", icon: HeartHandshake },
] as const;

export default function ImportPage() {
  const params = useParams<{ id: string }>();
  const fileRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["value"] | "">("");
  const [preview, setPreview] = useState<any>(null);
  const [message, setMessage] = useState("");
  const [fileName, setFileName] = useState("");

  async function onFile(file: File) {
    if (!category) {
      setMessage("Elige primero la población.");
      return;
    }
    setFileName(file.name);
    const form = new FormData();
    form.set("file", file);
    form.set("institutionId", params.id);
    form.set("category", category);
    const response = await fetch("/api/admin/import/preview", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) {
      setPreview(null);
      setMessage(data.error || "No se pudo leer el archivo");
      return;
    }
    setPreview(data);
    setMessage("");
  }

  async function downloadErrors() {
    const response = await fetch("/api/admin/import/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ errors: preview.errors }),
    });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "errores-importacion.xlsx";
    link.click();
  }

  async function confirm() {
    const response = await fetch("/api/admin/import/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        institutionId: params.id,
        category,
        fileName: preview.fileName,
        ready: preview.ready,
        duplicates: preview.duplicates,
        errors: preview.errors,
      }),
    });
    const data = await response.json();
    setMessage(response.ok ? `Importación confirmada: ${data.importedRows} registros.` : data.error);
  }

  return (
    <div className="space-y-3">
      <BackButton href={`/admin/instituciones/${params.id}`} />
      <div className="passir-card space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Importar población</h1>
          </div>
          <a className="passir-btn px-3 py-2 text-sm" href="/api/admin/import/template">
            <Download size={15} strokeWidth={2} />
            Plantilla
          </a>
        </div>

        <p className="text-xs leading-5 text-slate-500">
          7 columnas: tipo_documento, numero_documento, nombre_completo, edad, genero, vereda, institucion_educativa.
          Archivo .xlsx. Género: FEMENINO, MASCULINO u OTRO.
        </p>

        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((item) => {
            const Icon = item.icon;
            const active = category === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setCategory(item.value);
                  setPreview(null);
                  setFileName("");
                  setMessage("");
                }}
                className={`rounded-2xl border px-2 py-2.5 text-center ${
                  active ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white"
                }`}
              >
                <span className={`mx-auto grid h-8 w-8 place-items-center rounded-xl ${active ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-700"}`}>
                  <Icon size={16} strokeWidth={1.75} />
                </span>
                <span className="mt-1.5 block text-sm font-medium text-slate-900">{item.title}</span>
                <span className="block text-[11px] text-slate-500">{item.note}</span>
              </button>
            );
          })}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".xlsx"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
        />
        <button
          type="button"
          className="passir-btn w-full py-2.5 text-sm"
          disabled={!category}
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={16} strokeWidth={2} />
          Cargar Excel
        </button>
        {fileName && (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <FileSpreadsheet size={16} strokeWidth={1.75} />
            {fileName}
          </p>
        )}
      </div>

      {preview && (
        <div className="passir-card space-y-2 p-4">
          <p className="text-sm">Leídas {preview.totalRows} · Listas {preview.ready.length} · Duplicados {preview.duplicates.length} · Errores {preview.errors.length}</p>
          {preview.ready.slice(0, 8).map((row: any) => (
            <p key={row.documentNumber} className="text-sm">{row.fullName} · {row.documentNumber} · {row.vereda}</p>
          ))}
          {preview.errors.length > 0 && (
            <button className="passir-btn w-full bg-slate-700 py-2.5 text-sm" type="button" onClick={downloadErrors}>
              Descargar errores
            </button>
          )}
          <button className="passir-btn w-full py-2.5 text-sm" type="button" onClick={confirm}>
            Confirmar importación
          </button>
        </div>
      )}
      {message && <p className="text-sm text-slate-600">{message}</p>}
    </div>
  );
}
