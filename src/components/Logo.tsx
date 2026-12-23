import Image from "next/image";

export function Logo({ compact = false }: { compact?: boolean }) {
  const size = compact ? 36 : 72;
  return (
    <div className="flex items-center gap-2.5">
      <Image
        src="/passir-logo.png"
        alt="Passir"
        width={size}
        height={size}
        className="rounded-full"
        priority
      />
      <div>
        <p className={`font-semibold tracking-tight text-slate-900 ${compact ? "text-base" : "text-2xl"}`}>Passir</p>
        {!compact && <p className="text-sm text-slate-500">Cuidamos hoy, construimos bienestar</p>}
      </div>
    </div>
  );
}
