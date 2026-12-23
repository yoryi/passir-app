"use client";

import { FormEvent, useEffect, useState } from "react";
import { Plus } from "lucide-react";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  DIGITADOR: "Digitador",
  PSICOLOGO: "Psicólogo",
};

const emptyForm = { fullName: "", email: "", password: "", role: "DIGITADOR" };

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);

  async function load() {
    const usersRes = await fetch("/api/admin/users");
    setUsers(await usersRes.json());
  }

  useEffect(() => {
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

  function closeModal() {
    setOpen(false);
    setError("");
    setForm(emptyForm);
  }

  async function createUser(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setSaving(false);
    if (!response.ok) {
      setError(data.error || "No se pudo crear el usuario");
      return;
    }
    closeModal();
    await load();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Usuarios</h1>
          <p className="text-sm text-slate-500">{users.length} cuentas registradas</p>
        </div>
        <button className="passir-btn px-4 py-2.5 text-sm" type="button" onClick={() => setOpen(true)}>
          <Plus size={16} strokeWidth={2} />
          Crear usuario
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {users.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Aún no hay usuarios.</p>
        ) : (
          users.map((user, index) => (
            <div
              key={user.id}
              className={`flex items-start justify-between gap-4 px-4 py-3.5 ${index > 0 ? "border-t border-slate-100" : ""}`}
            >
              <div>
                <p className="font-medium text-slate-900">{user.fullName}</p>
                <p className="text-sm text-slate-500">{user.email}</p>
                {user.role === "DIGITADOR" && (
                  <p className="mt-1 text-xs text-slate-400">Puede navegar entre instituciones</p>
                )}
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {ROLE_LABELS[user.role] || user.role}
              </span>
            </div>
          ))
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center" onClick={closeModal}>
          <form
            onSubmit={createUser}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Crear usuario</h2>
                <p className="text-sm text-slate-500">El digitador podrá entrar a cualquier institución activa.</p>
              </div>
              <button type="button" className="text-sm text-slate-400" onClick={closeModal}>
                Cerrar
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-sm text-slate-600">
                Nombre
                <input className="passir-input mt-1" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
              </label>
              <label className="block text-sm text-slate-600">
                Correo
                <input className="passir-input mt-1" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </label>
              <label className="block text-sm text-slate-600">
                Contraseña
                <input className="passir-input mt-1" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </label>
              <label className="block text-sm text-slate-600">
                Rol
                <select className="passir-input mt-1" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="DIGITADOR">Digitador</option>
                  <option value="PSICOLOGO">Psicólogo</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </label>
            </div>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

            <div className="mt-5 flex gap-2">
              <button type="button" className="flex-1 rounded-full border border-slate-200 py-2.5 text-sm font-medium text-slate-600" onClick={closeModal}>
                Cancelar
              </button>
              <button className="passir-btn flex-1 py-2.5 text-sm" disabled={saving}>
                {saving ? "Guardando..." : "Crear"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
