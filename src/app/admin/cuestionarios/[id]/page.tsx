"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { BackButton } from "@/components/BackButton";

export default function QuestionnaireEditorPage() {
  const params = useParams<{ id: string }>();
  const fileRef = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<any>(null);
  const [preview, setPreview] = useState<any>(null);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch(`/api/admin/questionnaires/${params.id}`);
    setData(await response.json());
  }

  useEffect(() => {
    load();
  }, [params.id]);

  const published = data?.versions?.find((version: any) => version.status === "PUBLISHED");
  const current = published || data?.versions?.[0];

  async function onFile(file: File) {
    setFileName(file.name);
    const form = new FormData();
    form.set("file", file);
    const response = await fetch(`/api/admin/questionnaires/${params.id}/import/preview`, {
      method: "POST",
      body: form,
    });
    const result = await response.json();
    if (!response.ok) {
      setPreview(null);
      setMessage(result.error || "No se pudo leer el archivo");
      return;
    }
    setPreview(result);
    setMessage("");
  }

  async function confirmImport() {
    const response = await fetch(`/api/admin/questionnaires/${params.id}/import/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: preview.fileName, ready: preview.ready }),
    });
    const result = await response.json();
    if (!response.ok) {
      setMessage(result.error || "No se pudo importar");
      return;
    }
    setPreview(null);
    setFileName("");
    setMessage(
      result.imported === 1
        ? `Cuestionario actualizado con 1 pregunta. Versión publicada: v${result.version}.`
        : `Cuestionario actualizado con ${result.imported} preguntas. Versión publicada: v${result.version}.`,
    );
    await load();
  }

  if (!data) return <p className="text-sm text-slate-500">Cargando...</p>;
  if (data.error) return <p>{data.error}</p>;

  return (
    <div className="space-y-3">
      <BackButton href="/admin/cuestionarios" />
      <div className="passir-card space-y-3 p-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{data.name}</h1>
          <p className="text-sm text-slate-500">Versión publicada: v{published?.version || "-"}</p>
        </div>
        <button className="passir-btn w-full py-2.5 text-sm" type="button" onClick={() => fileRef.current?.click()}>
          <Upload size={16} strokeWidth={2} />
          Importar
        </button>
      </div>

      <div className="passir-card space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs leading-5 text-slate-500">
            Cada importación actualiza el cuestionario con las preguntas del Excel.
            11 columnas: dimension, pregunta, opcion_1 a opcion_4, puntaje_1 a puntaje_4, obligatoria.
          </p>
          <a className="passir-btn shrink-0 px-3 py-2 text-sm" href={`/api/admin/questionnaires/${params.id}/export`}>
            <Download size={15} strokeWidth={2} />
            Excel
          </a>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
        />
        {fileName && (
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <FileSpreadsheet size={16} strokeWidth={1.75} />
            {fileName}
          </p>
        )}
      </div>

      {preview && (
        <div className="passir-card space-y-2 p-4">
          <p className="text-sm">Leídas {preview.totalRows} · Listas {preview.ready.length} · Errores {preview.errors.length}</p>
          <p className="text-xs text-slate-500">Al confirmar, estas preguntas actualizan el cuestionario.</p>
          {preview.ready.slice(0, 8).map((row: any) => (
            <p key={`${row.rowNumber}-${row.text}`} className="text-sm">{row.dimension} · {row.text}</p>
          ))}
          {preview.errors.map((item: any) => (
            <p key={item.rowNumber} className="text-sm text-red-600">Fila {item.rowNumber}: {item.message}</p>
          ))}
          <button className="passir-btn w-full py-2.5 text-sm" type="button" disabled={!preview.ready.length} onClick={confirmImport}>
            Actualizar cuestionario
          </button>
        </div>
      )}

      {current?.questions?.map((question: any) => (
        <div key={question.id} className="passir-card p-4">
          <p className="font-semibold">{question.order}. {question.text}</p>
          <p className="text-sm text-slate-500">{question.dimension.name} · {question.active ? "Activa" : "Inactiva"}</p>
        </div>
      ))}
      {message && <p className="text-sm text-slate-600">{message}</p>}
    </div>
  );
}
