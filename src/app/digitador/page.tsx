"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Download, MapPinned } from "lucide-react";
import { getInstitutions, getMeta, type LocalInstitution } from "@/lib/offline/db";
import { refreshFieldData } from "@/lib/offline/sync";

export default function DigitadorHomePage() {
  const [institutions, setInstitutions] = useState<LocalInstitution[]>([]);
  const [downloadedAt, setDownloadedAt] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    setInstitutions(await getInstitutions());
    setDownloadedAt(await getMeta("downloadedAt"));
  }

  useEffect(() => {
    setOnline(navigator.onLine);
    load();
    window.addEventListener("passir-data", load);
    return () => window.removeEventListener("passir-data", load);
  }, []);

  async function download() {
    setDownloading(true);
    setMessage("");
    try {
      await refreshFieldData();
      await load();
      setMessage("Datos actualizados. Ya puedes trabajar sin cobertura.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo descargar");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Instituciones</h1>
          <p className="mt-1 text-sm text-slate-500">
            Elige el territorio donde vas a encuestar. Puedes cambiar de institución cuando lo necesites.
          </p>
          <p className="mt-2 text-xs text-slate-400">
            {online ? "Con conexión" : "Sin conexión"}
            {downloadedAt ? ` · Datos locales · ${new Date(downloadedAt).toLocaleString()}` : " · Aún no hay datos descargados"}
          </p>
        </div>
        <button
          type="button"
          className="passir-btn shrink-0 px-3.5 py-2.5 text-sm"
          onClick={download}
          disabled={!online || downloading}
        >
          <Download size={16} strokeWidth={2} />
          {downloading ? "Descargando..." : "Descargar"}
        </button>
      </div>

      {message && <p className="text-sm text-slate-600">{message}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {institutions.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No hay instituciones descargadas. Descarga los datos si tienes conexión.</p>
        ) : (
          institutions.map((institution, index) => (
            <Link
              key={institution.id}
              href={`/digitador/institucion/${institution.id}`}
              className={`flex items-center gap-3 px-4 py-4 ${index > 0 ? "border-t border-slate-100" : ""}`}
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
                <MapPinned size={18} strokeWidth={1.75} />
              </span>
              <div className="flex-1">
                <p className="font-medium text-slate-900">{institution.name}</p>
                <p className="text-sm text-slate-500">{institution.municipality} · {institution.vereda}</p>
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
