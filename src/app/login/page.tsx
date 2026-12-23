"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { APP_VERSION } from "@/lib/app-version";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error || "No se pudo iniciar sesión");
      return;
    }
    router.push(data.home);
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <input className="passir-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo electrónico" />
          <input className="passir-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="passir-btn w-full" disabled={loading}>
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-400">v {APP_VERSION}</p>
      </div>
    </div>
  );
}
