"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { readWorkspace, workspaceQuery, WORKSPACE_EVENT, type PsychologistWorkspace } from "@/lib/psicologo-workspace";

type Activity = {
  id: string;
  scheduledAt: string;
  type: string;
  description: string;
  status: "PROGRAMADA" | "REALIZADA" | "CANCELADA";
  beneficiary: { fullName: string };
};

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const STATUS_LABELS = {
  PROGRAMADA: "Programada",
  REALIZADA: "Realizada",
  CANCELADA: "Cancelada",
};

const STATUS_BADGE = {
  PROGRAMADA: "bg-amber-50 text-amber-700",
  REALIZADA: "bg-emerald-50 text-emerald-700",
  CANCELADA: "bg-slate-100 text-slate-500",
};

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function mondayIndex(date: Date) {
  return (date.getDay() + 6) % 7;
}

export default function CalendarPage() {
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [cursor, setCursor] = useState<Date | null>(null);
  const [selected, setSelected] = useState<Date | null>(null);
  const [mounted, setMounted] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [workspace, setWorkspace] = useState<PsychologistWorkspace | null>(null);
  const [pending, setPending] = useState<{ id: string; status: "REALIZADA" | "CANCELADA"; name: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const today = new Date();
    setCursor(today);
    setSelected(today);
    setWorkspace(readWorkspace());
    setMounted(true);

    function sync() {
      setWorkspace(readWorkspace());
    }
    window.addEventListener(WORKSPACE_EVENT, sync);
    return () => window.removeEventListener(WORKSPACE_EVENT, sync);
  }, []);

  const range = useMemo(() => {
    const base = cursor ?? new Date(0);
    const start = new Date(base);
    const end = new Date(base);
    if (view === "month") {
      start.setDate(1);
      start.setDate(start.getDate() - mondayIndex(start));
      end.setMonth(end.getMonth() + 1, 0);
      end.setDate(end.getDate() + (6 - mondayIndex(end)));
    } else if (view === "week") {
      start.setDate(start.getDate() - mondayIndex(start));
      end.setTime(start.getTime());
      end.setDate(start.getDate() + 6);
    }
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }, [cursor, view]);

  async function load() {
    if (!workspace) {
      setActivities([]);
      return;
    }
    const params = workspaceQuery(workspace);
    params.set("from", range.start.toISOString());
    params.set("to", range.end.toISOString());
    const response = await fetch(`/api/psicologo/activities?${params}`);
    const data = await response.json();
    setActivities(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    if (!mounted || !cursor) return;
    load();
  }, [mounted, cursor, workspace, range.start.toISOString(), range.end.toISOString()]);

  async function confirmStatus() {
    if (!pending) return;
    setSaving(true);
    await fetch("/api/psicologo/activities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: pending.id, status: pending.status }),
    });
    setPending(null);
    setSaving(false);
    await load();
  }

  function shift(direction: number) {
    if (!cursor) return;
    const next = new Date(cursor);
    if (view === "month") next.setMonth(next.getMonth() + direction, 1);
    else if (view === "week") next.setDate(next.getDate() + direction * 7);
    else next.setDate(next.getDate() + direction);
    setCursor(next);
    setSelected(next);
  }

  const monthCells = useMemo(() => {
    if (!cursor) return [];
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const cells: (Date | null)[] = Array.from({ length: mondayIndex(first) }, () => null);
    for (let day = 1; day <= days; day += 1) {
      cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), day));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const weekDays = useMemo(() => {
    if (!cursor) return [];
    const start = startOfDay(cursor);
    start.setDate(start.getDate() - mondayIndex(start));
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      return day;
    });
  }, [cursor]);

  const selectedActivities = activities.filter((item) => selected && sameDay(new Date(item.scheduledAt), selected));
  const title =
    mounted && cursor
      ? view === "day"
        ? cursor.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })
        : cursor.toLocaleDateString("es-CO", { month: "long", year: "numeric" })
      : "";

  function dayActivities(day: Date) {
    return activities.filter((item) => sameDay(new Date(item.scheduledAt), day));
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Calendario</h1>
        <p className="text-sm text-slate-500">Las actividades las programa el administrador. Aquí ves los días y el estado de cada una.</p>
      </div>

      {!workspace && (
        <p className="text-sm text-slate-500">Elige una institución o vereda para ver el calendario.</p>
      )}

      <div className="passir-card p-4">
        <div className="flex gap-2">
          {(["month", "week", "day"] as const).map((item) => (
            <button
              key={item}
              className={`rounded-full px-3 py-1 text-sm ${view === item ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}
              onClick={() => setView(item)}
            >
              {item === "month" ? "Mensual" : item === "week" ? "Semanal" : "Diario"}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <button className="rounded-full bg-slate-100 px-3 py-1 text-sm" onClick={() => shift(-1)}>
            Anterior
          </button>
          <p className="flex-1 text-center font-semibold capitalize">{title}</p>
          <button className="rounded-full bg-slate-100 px-3 py-1 text-sm" onClick={() => shift(1)}>
            Siguiente
          </button>
        </div>

        {view === "month" && (
          <div className="mt-4">
            <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((day, index) => {
                if (!day) return <div key={`empty-${index}`} className="h-14 rounded-xl bg-slate-50" />;
                const items = dayActivities(day);
                const isSelected = selected ? sameDay(day, selected) : false;
                const isToday = mounted && sameDay(day, new Date());
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => {
                      setSelected(day);
                      setCursor(day);
                    }}
                    className={`flex h-14 flex-col items-center justify-center rounded-xl text-sm ${
                      isSelected ? "bg-blue-600 text-white" : isToday ? "bg-blue-50 text-blue-700" : "bg-white text-slate-700"
                    }`}
                  >
                    <span className="font-semibold">{day.getDate()}</span>
                    {items.length > 0 && (
                      <span className={`mt-1 h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : "bg-blue-500"}`} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {view === "week" && (
          <div className="mt-4 grid grid-cols-7 gap-1">
            {weekDays.map((day) => {
              const items = dayActivities(day);
              const isSelected = selected ? sameDay(day, selected) : false;
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => {
                    setSelected(day);
                    setCursor(day);
                  }}
                  className={`rounded-xl px-1 py-3 text-center ${isSelected ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-700"}`}
                >
                  <p className="text-[10px] uppercase">{WEEKDAYS[mondayIndex(day)]}</p>
                  <p className="text-lg font-semibold">{day.getDate()}</p>
                  <p className={`text-[10px] ${isSelected ? "text-blue-100" : "text-slate-400"}`}>{items.length}</p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="font-semibold">
          {selected && mounted
            ? selected.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })
            : "Actividades del día"}
        </h2>
        {selectedActivities.length === 0 && <p className="text-sm text-slate-500">No hay actividades este día.</p>}
        {selectedActivities.map((item) => (
          <div key={item.id} className="passir-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{item.beneficiary.fullName}</p>
                <p className="text-sm text-slate-500">
                  {mounted ? new Date(item.scheduledAt).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }) : ""} · {item.type}
                </p>
              </div>
              <span className={`badge ${STATUS_BADGE[item.status]}`}>{STATUS_LABELS[item.status]}</span>
            </div>
            {item.description && <p className="mt-2 text-sm text-slate-600">{item.description}</p>}
            {item.status === "PROGRAMADA" && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white shadow-[0_8px_18px_-12px_rgba(5,150,105,0.9)] transition hover:bg-emerald-700"
                  onClick={() => setPending({ id: item.id, status: "REALIZADA", name: item.beneficiary.fullName })}
                >
                  <Check size={16} strokeWidth={2.25} />
                  Marcar realizada
                </button>
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                  onClick={() => setPending({ id: item.id, status: "CANCELADA", name: item.beneficiary.fullName })}
                >
                  <X size={16} strokeWidth={2.25} />
                  Cancelar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {pending && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/40 px-5">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl">
            <p className="text-lg font-semibold text-slate-900">
              {pending.status === "REALIZADA" ? "¿Marcar como realizada?" : "¿Cancelar esta actividad?"}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {pending.status === "REALIZADA"
                ? `Vas a marcar el seguimiento de ${pending.name} como realizado.`
                : `Vas a cancelar el seguimiento de ${pending.name}.`}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="rounded-full border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600"
                onClick={() => setPending(null)}
                disabled={saving}
              >
                Volver
              </button>
              <button
                type="button"
                className={`rounded-full px-3 py-2.5 text-sm font-semibold text-white ${
                  pending.status === "REALIZADA" ? "bg-emerald-600" : "bg-slate-800"
                }`}
                onClick={confirmStatus}
                disabled={saving}
              >
                {saving ? "Guardando..." : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
