import { AppShell } from "@/components/AppShell";
import { PsychologistWorkspaceBar } from "@/components/PsychologistWorkspaceBar";

export default function PsychologistLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      title="Acompañamiento"
      nav={[
        { href: "/psicologo", label: "Clasificación", icon: "classification" },
        { href: "/psicologo/calendario", label: "Calendario", icon: "calendar" },
      ]}
    >
      <PsychologistWorkspaceBar />
      {children}
    </AppShell>
  );
}
