"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LegacyCategoryRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/digitador");
  }, [router]);

  return <p className="text-sm text-slate-500">Elige primero una institución.</p>;
}
