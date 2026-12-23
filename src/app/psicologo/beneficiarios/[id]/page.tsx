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
            {latest.answers.map((answer: any) => (
              <p key={answer.id} className="text-sm">{answer.question.text}: {answer.question.options.find((option: any) => option.value === String(answer.value))?.label || String(answer.value)}</p>
            ))}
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
