"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { BackButton } from "@/components/BackButton";
import { CATEGORY_TO_SLUG } from "@/lib/constants";
import {
  getBeneficiaries,
  getEvaluationByBeneficiary,
  getQuestionnaire,
  saveEvaluation,
  type LocalQuestionnaire,
} from "@/lib/offline/db";

export default function SurveyPage() {
  const params = useParams<{ beneficiaryId: string }>();
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [institutionId, setInstitutionId] = useState("");
  const [questionnaire, setQuestionnaire] = useState<LocalQuestionnaire | null>(null);
  const [clientUuid, setClientUuid] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [locked, setLocked] = useState(false);
  const [updateCount, setUpdateCount] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const beneficiary = (await getBeneficiaries()).find((item) => item.id === params.beneficiaryId);
      if (!beneficiary) {
        setMessage("No está en la población descargada.");
        return;
      }
      setName(beneficiary.fullName);
      setCategory(beneficiary.category);
      setInstitutionId(beneficiary.institutionId);
      const published = await getQuestionnaire(beneficiary.category);
      if (!published?.questions?.length) {
        setMessage("Este cuestionario todavía no tiene preguntas publicadas.");
      }
      setQuestionnaire(published);
      const existing = await getEvaluationByBeneficiary(beneficiary.id);
      if (existing) {
        setClientUuid(existing.clientUuid);
        setLocked(existing.locked);
        setUpdateCount(existing.updateCount);
        const map: Record<string, string> = {};
        for (const answer of existing.answers) map[answer.questionId] = String(answer.value ?? "");
        setAnswers(map);
      } else {
        setClientUuid(uuidv4());
      }
    }
    load();
  }, [params.beneficiaryId]);

  const questions = questionnaire?.questions ?? [];
  const current = questions[index];
  const progress = questions.length ? Math.round(((index + 1) / questions.length) * 100) : 0;

  const payloadAnswers = useMemo(
    () => Object.entries(answers).map(([questionId, value]) => ({ questionId, value })),
    [answers],
  );

  async function persist(status: "DRAFT" | "COMPLETED") {
    if (!questionnaire) return;
    await saveEvaluation({
      clientUuid,
      beneficiaryId: params.beneficiaryId,
      beneficiaryName: name,
      category,
      questionnaireVersionId: questionnaire.versionId,
      answers: payloadAnswers,
      status,
      locked,
      updateCount,
      updatedAt: new Date().toISOString(),
    });
  }

  useEffect(() => {
    if (!clientUuid || !questionnaire || locked) return;
    const timer = setTimeout(() => {
      persist("DRAFT");
    }, 400);
    return () => clearTimeout(timer);
  }, [answers, clientUuid, questionnaire, locked]);

  async function complete() {
    const missing = questions.filter((question) => question.required && !answers[question.id]);
    if (missing.length) {
      setMessage("Responde todas las preguntas obligatorias.");
      return;
    }
    await persist("COMPLETED");
    router.push("/digitador/finalizadas");
  }

  const categorySlug = CATEGORY_TO_SLUG[category as keyof typeof CATEGORY_TO_SLUG];
  const backHref = institutionId && categorySlug
    ? `/digitador/institucion/${institutionId}/${categorySlug}`
    : "/digitador";

  if (!questionnaire) {
    return (
      <div className="space-y-3">
        <BackButton href={backHref} />
        <p>{message || "Cargando cuestionario..."}</p>
      </div>
    );
  }
  if (!questions.length) {
    return (
      <div className="space-y-3">
        <BackButton href={backHref} />
        <p>Este cuestionario todavía no tiene preguntas publicadas.</p>
      </div>
    );
  }
  if (locked) {
    return (
      <div className="space-y-3">
        <BackButton href={backHref} />
        <p>Este registro está bloqueado. Ya no admite modificaciones.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <BackButton href={backHref} />
      <div className="passir-card p-5">
        <p className="text-sm text-slate-500">{questionnaire.name} · versión {questionnaire.version}</p>
        <h1 className="text-xl font-bold">{name}</h1>
        <div className="mt-3 h-2 rounded-full bg-slate-100">
          <div className="h-2 rounded-full bg-blue-600" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-sm text-slate-500">Pregunta {index + 1} de {questions.length} · {current?.dimensionName}</p>
      </div>

      {current && (
        <div className="passir-card p-5">
          {current.helpText && <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-slate-400">{current.helpText}</p>}
          <p className="text-lg font-semibold">{current.text}</p>
          <div className="mt-4 space-y-2">
            {current.options.map((option) => (
              <label key={option.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-3">
                <input
                  type="radio"
                  name={current.id}
                  checked={answers[current.id] === option.value}
                  onChange={() => setAnswers((prev) => ({ ...prev, [current.id]: option.value }))}
                />
                {option.label}
              </label>
            ))}
          </div>
        </div>
      )}

      {message && <p className="text-sm text-red-600">{message}</p>}

      <div className="flex gap-2">
        <button className="passir-btn flex-1 bg-slate-600" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>
          Anterior
        </button>
        {index < questions.length - 1 ? (
          <button
            className="passir-btn flex-1"
            onClick={() => {
              if (current?.required && !answers[current.id]) {
                setMessage("Responde esta pregunta para continuar.");
                return;
              }
              setMessage("");
              setIndex((value) => value + 1);
            }}
          >
            Siguiente
          </button>
        ) : (
          <button className="passir-btn flex-1" onClick={complete}>
            Finalizar encuesta
          </button>
        )}
      </div>
    </div>
  );
}
