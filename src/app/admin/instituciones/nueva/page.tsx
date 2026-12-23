"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BackButton } from "@/components/BackButton";
import { SearchSelect } from "@/components/SearchSelect";
import { COLOMBIA_DEPARTMENTS, municipalitiesFor } from "@/lib/colombia";
import { LOCATION_TYPE_LABELS, LOCATION_TYPE_OPTIONS, ZONE_LABELS, ZONE_OPTIONS } from "@/lib/constants";

type CoverageKind = "INSTITUCION" | "COMUNA_VEREDA";

export default function NewInstitutionPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [kind, setKind] = useState<CoverageKind>("INSTITUCION");
  const [form, setForm] = useState({
    zone: "",
    department: "",
    municipality: "",
    name: "",
    neighborhood: "",
    address: "",
    locationType: "INSTITUCION_EDUCATIVA",
  });

  const departments = useMemo(() => COLOMBIA_DEPARTMENTS.map((item) => item.name), []);
  const municipalities = useMemo(
    () => municipalitiesFor(form.department).map((item) => item.name),
    [form.department],
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.zone) {
      setError("Selecciona rural o urbana");
      return;
    }
    if (!form.department || !form.municipality) {
      setError("Selecciona departamento y municipio");
      return;
    }
    const response = await fetch("/api/admin/institutions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, kind }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "No se pudo crear");
      return;
    }
    router.push(`/admin/instituciones/${data.id}`);
  }

  return (
    <div className="space-y-3">
      <BackButton href="/admin" />
      <form onSubmit={onSubmit} className="passir-card space-y-3 p-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Nuevo registro</h1>
        <p className="text-sm text-slate-500">Institución o comuna / vereda</p>
      </div>

      <div className="inline-flex rounded-full bg-slate-100 p-0.5 text-sm">
        <button
          type="button"
          onClick={() => {
            setKind("INSTITUCION");
            setError("");
          }}
          className={`rounded-full px-3 py-1.5 ${kind === "INSTITUCION" ? "bg-white font-medium text-slate-800 shadow-sm" : "text-slate-500"}`}
        >
          Institución
        </button>
        <button
          type="button"
          onClick={() => {
            setKind("COMUNA_VEREDA");
            setError("");
          }}
          className={`rounded-full px-3 py-1.5 ${kind === "COMUNA_VEREDA" ? "bg-white font-medium text-slate-800 shadow-sm" : "text-slate-500"}`}
        >
          Comuna - Vereda
        </button>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-600">Zona</p>
        <div className="grid grid-cols-2 gap-2">
          {ZONE_OPTIONS.map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => setForm({ ...form, zone })}
              className={`rounded-2xl border px-3 py-2.5 text-sm ${
                form.zone === zone ? "border-blue-600 bg-blue-50 font-medium text-blue-700" : "border-slate-200 text-slate-600"
              }`}
            >
              {ZONE_LABELS[zone]}
            </button>
          ))}
        </div>
      </div>

      <SearchSelect
        label="Departamento"
        placeholder="Buscar y seleccionar departamento"
        value={form.department}
        options={departments}
        onChange={(department) => setForm({ ...form, department, municipality: "" })}
      />
      <SearchSelect
        label="Municipio"
        placeholder="Buscar y seleccionar municipio"
        value={form.municipality}
        options={municipalities}
        disabled={!form.department}
        disabledHint="Primero selecciona un departamento"
        onChange={(municipality) => setForm({ ...form, municipality })}
      />

      <label className="block text-sm font-medium text-slate-600">
        {kind === "INSTITUCION" ? "Nombre institución" : "Nombre comunidad"}
        <input
          className="passir-input mt-1.5"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-600">
        Barrio
        <input
          className="passir-input mt-1.5"
          value={form.neighborhood}
          onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
          required
        />
      </label>
      {kind === "COMUNA_VEREDA" && (
        <label className="block text-sm font-medium text-slate-600">
          Dirección
          <input
            className="passir-input mt-1.5"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
        </label>
      )}
      <label className="block text-sm font-medium text-slate-600">
        Tipo
        <select
          className="passir-input mt-1.5"
          value={form.locationType}
          onChange={(e) => setForm({ ...form, locationType: e.target.value })}
        >
          {LOCATION_TYPE_OPTIONS.map((type) => (
            <option key={type} value={type}>
              {LOCATION_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="passir-btn w-full">Guardar</button>
    </form>
    </div>
  );
}
