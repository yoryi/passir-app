import { AppShell } from "@/components/AppShell";
import { RegisterSW } from "@/components/RegisterSW";
import { DigitadorSyncBoot } from "@/components/DigitadorSyncBoot";

export default function DigitadorLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      title="Trabajo de campo"
      nav={[
        { href: "/digitador", label: "Inicio", icon: "home" },
        { href: "/digitador/finalizadas", label: "Encuestas", icon: "surveys" },
      ]}
    >
      <RegisterSW />
      <DigitadorSyncBoot />
      {children}
    </AppShell>
  );
}
