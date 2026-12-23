"use client";

import { FormEvent, useEffect, useState } from "react";
import { Plus, X } from "lucide-react";

type Activity = {
  id: string;
  scheduledAt: string;
  type: string;
  description: string;
  status: string;
  beneficiary: { fullName: string };
  psychologist: { fullName: string };
};

const STATUS_LABELS: Record<string, string> = {
  PROGRAMADA: "Programada",
  REALIZADA: "Realizada",
  CANCELADA: "Cancelada",
};

const emptyForm = {
  institutionId: "",
  beneficiaryId: "",
  psychologistId: "",
  date: "",
  time: "09:00",
  type: "Seguimiento",
  description: "",
};

export default function AdminActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [psychologists, setPsychologists] = useState<{ id: string; fullName: string }[]>([]);
  const [institutions, setInstitutions] = useState<{ id: string; name: string; municipality: string }[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<{ id: string; fullName: string; institutionId: string; institutionName: string }[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function load() {
    const response = await fetch("/api/admin/activities");
    const data = await response.json();
    setActivities(data.activities || []);
    setPsychologists(data.psychologists || []);
    setInstitutions(data.institutions || []);
    setBeneficiaries(data.beneficiaries || []);
    setForm((current) => ({
      ...current,
      psychologistId: current.psychologistId || data.psychologists?.[0]?.id || "",
    }));
    return data;
  }

  useEffect(() => {
    setMounted(true);
    load();
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeModal();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function openModal() {
    setError("");
    const data = await load();
    setForm({
      ...emptyForm,
      psychologistId: data.psychologists?.[0]?.id || "",
    });
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    setError("");
    setSaving(false);
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const response = await fetch("/api/admin/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        scheduledAt: new Date(`${form.date}T${form.time}:00`).toISOString(),
      }),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) {
      setError(data.error || "No se pudo programar");
      return;
    }
    closeModal();
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Agenda</h1>
          <p className="text-sm text-slate-500">Programa las actividades que verá el psicólogo</p>
        </div>
        <button className="passir-btn shrink-0 whitespace-nowrap px-3.5 py-2.5 text-sm" type="button" onClick={openModal}>
          <Plus size={16} strokeWidth={2} />
          Nueva actividad
        </button>
      </div>

      <div className="space-y-2">
        {activities.length === 0 && <p className="text-sm text-slate-500">Aún no hay actividades programadas.</p>}
        {activities.map((item) => (
          <div key={item.id} className="passir-card px-3.5 py-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{item.beneficiary.fullName}</p>
                <p className="truncate text-xs text-slate-500">
                  {mounted ? new Date(item.scheduledAt).toLocaleString("es-CO") : ""} · {item.psychologist.fullName} · {item.type}
                </p>
              </div>
              <span className="badge bg-slate-100 text-slate-500">{STATUS_LABELS[item.status] || item.status}</span>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-4 sm:items-center" onClick={closeModal}>
          <form
            onSubmit={create}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Nueva actividad</h2>
                <p className="text-sm text-slate-500">Quedará visible en el calendario del psicólogo</p>
              </div>
              <button
                type="button"
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                onClick={closeModal}
                aria-label="Cerrar"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            <div className="space-y-3 px-5 py-4">
              <label className="block text-xs font-medium text-slate-500">
                Institución
                <select
                  className="passir-input passir-input-compact mt-1 text-sm"
                  value={form.institutionId}
                  onChange={(e) => setForm({ ...form, institutionId: e.target.value, beneficiaryId: "" })}
                  required
                >
                  <option value="">Seleccionar</option>
                  {institutions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.municipality}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-500">
                Beneficiario
                <select
                  className="passir-input passir-input-compact mt-1 text-sm"
                  value={form.beneficiaryId}
                  onChange={(e) => setForm({ ...form, beneficiaryId: e.target.value })}
                  required
                  disabled={!form.institutionId}
                >
                  <option value="">
                    {!form.institutionId
                      ? "Primero elige la institución"
                      : beneficiaries.some((item) => item.institutionId === form.institutionId)
                        ? "Seleccionar"
                        : "Esta institución aún no tiene población"}
                  </option>
                  {beneficiaries
                    .filter((item) => item.institutionId === form.institutionId)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.fullName}
                      </option>
                    ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-500">
                Psicólogo
                <select
                  className="passir-input passir-input-compact mt-1 text-sm"
                  value={form.psychologistId}
                  onChange={(e) => setForm({ ...form, psychologistId: e.target.value })}
                  required
                >
                  <option value="">Seleccionar</option>
                  {psychologists.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.fullName}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs font-medium text-slate-500">
                  Fecha
                  <input
                    className="passir-input passir-input-compact mt-1 text-sm"
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </label>
                <label className="block text-xs font-medium text-slate-500">
                  Hora
                  <input
                    className="passir-input passir-input-compact mt-1 text-sm"
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    required
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-500">
                Tipo
                <input
                  className="passir-input passir-input-compact mt-1 text-sm"
                  placeholder="Seguimiento"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  required
                />
              </label>
              <label className="block text-xs font-medium text-slate-500">
                Descripción
                <input
                  className="passir-input passir-input-compact mt-1 text-sm"
                  placeholder="Opcional"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>
              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>

            <div className="flex gap-2 border-t border-slate-100 px-5 py-4">
              <button
                type="button"
                className="flex-1 rounded-full border border-slate-200 py-2.5 text-sm font-medium text-slate-600"
                onClick={closeModal}
              >
                Cancelar
              </button>
              <button className="passir-btn flex-1 py-2.5 text-sm" disabled={saving}>
                {saving ? "Programando..." : "Programar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
