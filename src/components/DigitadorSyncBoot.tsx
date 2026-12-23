"use client";

import { useEffect } from "react";
import { refreshFieldData, syncEvaluations } from "@/lib/offline/sync";
import { getMeta } from "@/lib/offline/db";

export function DigitadorSyncBoot() {
  useEffect(() => {
    async function boot() {
      if (navigator.onLine) {
        try {
          await refreshFieldData();
        } catch {
          // keep local copy
        }
        await syncEvaluations();
      } else {
        const downloadedAt = await getMeta("downloadedAt");
        if (!downloadedAt) {
          console.warn("No hay datos locales. Descarga la jornada con conexión.");
        }
      }
    }

    boot();
    const onOnline = () => {
      syncEvaluations();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  return null;
}
