"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Baby, ChevronRight, HeartHandshake, Users } from "lucide-react";
import { BackButton } from "@/components/BackButton";
import { getInstitutions, type LocalInstitution } from "@/lib/offline/db";

const CATEGORIES = [
  { slug: "ninos", title: "Niños", text: "Población infantil", icon: Baby },
  { slug: "madres", title: "Madres cabeza de hogar", text: "Madres de esta institución", icon: Users },
  { slug: "adultos-mayores", title: "Adultos mayores", text: "Adultos mayores de esta institución", icon: HeartHandshake },
];

export default function InstitutionCategoriesPage() {
  const params = useParams<{ id: string }>();
  const [institution, setInstitution] = useState<LocalInstitution | null>(null);

  useEffect(() => {
    getInstitutions().then((rows) => setInstitution(rows.find((item) => item.id === params.id) || null));
  }, [params.id]);

  if (!institution) return <p className="text-sm text-slate-500">Cargando institución...</p>;

  return (
    <div className="space-y-5">
      <BackButton href="/digitador" />
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{institution.name}</h1>
        <p className="text-sm text-slate-500">{institution.municipality} · {institution.vereda}</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {CATEGORIES.map((category, index) => {
          const Icon = category.icon;
          return (
            <Link
              key={category.slug}
              href={`/digitador/institucion/${institution.id}/${category.slug}`}
              className={`flex items-center gap-3 px-4 py-4 ${index > 0 ? "border-t border-slate-100" : ""}`}
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
                <Icon size={18} strokeWidth={1.75} />
              </span>
              <div className="flex-1">
                <p className="font-medium text-slate-900">{category.title}</p>
                <p className="text-sm text-slate-500">{category.text}</p>
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
