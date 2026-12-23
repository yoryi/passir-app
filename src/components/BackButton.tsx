import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackButton({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Volver"
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm"
    >
      <ArrowLeft size={18} strokeWidth={2} />
    </Link>
  );
}
