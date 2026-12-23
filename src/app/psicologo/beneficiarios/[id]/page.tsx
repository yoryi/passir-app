"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/BackButton";
import { CLASSIFICATION_LABELS } from "@/lib/constants";

export default function BeneficiaryDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/psicologo/beneficiaries/${params.id}`).then((res) => res.json()).then(setData);
  }, [params.id]);

  if (!data) {
    return (
      <div className="space-y-3">
        <BackButton href="/psicologo" />
        <p>Cargando...</p>
      </div>
    );
  }
  if (data.error) {
    return (
      <div className="space-y-3">
        <BackButton href="/psicologo" />
        <p>{data.error}</p>
      </div>
    );
  }
  const latest = data.evaluations[0];
  const redFlagHits = (latest?.answers || []).filter(
    (answer: any) => answer.question?.isRedFlag && ["1", "SI", "SÍ", "TRUE"].includes(String(answer.value ?? "").trim().toUpperCase()),
  );

  return (
    <div className="space-y-4">
      <BackButton href="/psicologo" />
      <div className="passir-card p-5">
        <h1 className="text-xl font-bold">{data.fullName}</h1>
        <p className="text-sm text-slate-500">{data.age} años · {data.gender} · {data.institution.name} · {data.vereda}</p>
      </div>
      {latest ? (
        <>
          <div className="passir-card p-5">
            <h2 className="font-semibold">Resultado de evaluación</h2>
            <p>Puntaje: {latest.totalScore}</p>
            <p>Clasificación: {latest.classification ? CLASSIFICATION_LABELS[latest.classification as keyof typeof CLASSIFICATION_LABELS] : "Sin clasificar"}</p>
            {redFlagHits.length > 0 && (
              <p className="mt-2 text-sm font-medium text-red-700">
                Bandera roja afirmativa: {redFlagHits.length} {redFlagHits.length === 1 ? "ítem" : "ítems"}. Clasifica en riesgo alto.
              </p>
            )}
            <p className="text-sm text-slate-500">Versión del cuestionario: {latest.version.version}</p>
          </div>
          <div className="passir-card p-5">
            <h2 className="font-semibold">Puntuación por dimensión</h2>
            {latest.dimensionResults.map((item: any) => (
              <p key={item.id}>{item.dimension.name}: {item.score} · {item.classification ? CLASSIFICATION_LABELS[item.classification as keyof typeof CLASSIFICATION_LABELS] : ""}</p>
            ))}
          </div>
          <div className="passir-card p-5">
            <h2 className="font-semibold">Preguntas y respuestas</h2>
            {latest.answers.map((answer: any) => {
              const label = answer.question.options.find((option: any) => option.value === String(answer.value))?.label || String(answer.value);
              const flagged = answer.question.isRedFlag && ["1", "SI", "SÍ", "TRUE"].includes(String(answer.value ?? "").trim().toUpperCase());
              return (
                <p key={answer.id} className={`text-sm ${flagged ? "font-medium text-red-700" : ""}`}>
                  {answer.question.isRedFlag ? "Bandera roja · " : ""}
                  {answer.question.text}: {label}
                </p>
              );
            })}
          </div>
        </>
      ) : (
        <p>Aún no hay evaluación sincronizada.</p>
      )}
      <div className="passir-card p-5">
        <h2 className="font-semibold">Historial de evaluaciones</h2>
        {data.evaluations.map((item: any) => (
          <p key={item.id} className="text-sm">{item.submittedAt ? new Date(item.submittedAt).toLocaleString() : "Borrador"} · {item.classification ? CLASSIFICATION_LABELS[item.classification as keyof typeof CLASSIFICATION_LABELS] : "sin clasificar"} · actualizaciones {item.updateCount}</p>
        ))}
      </div>
      <div className="passir-card p-5">
        <h2 className="font-semibold">Historial de seguimiento</h2>
        {data.activities.map((item: any) => (
          <p key={item.id} className="text-sm">{new Date(item.scheduledAt).toLocaleString()} · {item.type} · {item.status}</p>
        ))}
      </div>
    </div>
  );
}
