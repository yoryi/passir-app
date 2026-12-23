import { AppShell } from "@/components/AppShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      title="Administración"
      nav={[
        { href: "/admin", label: "Territorio", icon: "territory" },
        { href: "/admin/usuarios", label: "Usuarios", icon: "users" },
        { href: "/admin/actividades", label: "Agenda", icon: "calendar" },
        { href: "/admin/cuestionarios", label: "Cuestionarios", icon: "questionnaires" },
        { href: "/admin/reportes", label: "Reportes", icon: "reports" },
      ]}
    >
      {children}
    </AppShell>
  );
}
