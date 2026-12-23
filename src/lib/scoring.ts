import type { Classification, Question, QuestionOption, ClassificationRule } from "@prisma/client";

export type AnswerInput = {
  questionId: string;
  value: unknown;
};

type QuestionWithOptions = Question & { options: QuestionOption[] };

function isAffirmative(value: unknown) {
  const text = String(value ?? "").trim().toUpperCase();
  return text === "1" || text === "SI" || text === "SÍ" || text === "TRUE";
}

export function scoreAnswer(question: QuestionWithOptions, value: unknown): number {
  if (value == null || value === "") return 0;
  if (question.type === "MULTIPLE" && Array.isArray(value)) {
    return question.options
      .filter((option) => value.includes(option.value))
      .reduce((sum, option) => sum + option.score, 0);
  }
  const match = question.options.find((option) => option.value === String(value));
  if (match) return match.score;
  if (question.type === "SCALE" || question.type === "NUMBER") {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : 0;
  }
  return 0;
}

export function classifyScore(
  score: number,
  rules: ClassificationRule[],
  dimensionId?: string | null,
): Classification | null {
  const scoped = rules.filter((rule) =>
    dimensionId ? rule.dimensionId === dimensionId : rule.dimensionId == null,
  );
  const match = scoped.find((rule) => score >= rule.minScore && score <= rule.maxScore);
  return match?.classification ?? null;
}

export function computeEvaluationScores(
  questions: QuestionWithOptions[],
  answers: AnswerInput[],
  rules: ClassificationRule[],
) {
  const byQuestion = new Map(answers.map((answer) => [answer.questionId, answer.value]));
  const answerScores = questions
    .filter((question) => question.active)
    .map((question) => ({
      questionId: question.id,
      value: byQuestion.get(question.id) ?? null,
      score: scoreAnswer(question, byQuestion.get(question.id)),
      dimensionId: question.dimensionId,
    }));

  const dimensionScores = new Map<string, number>();
  for (const item of answerScores) {
    dimensionScores.set(item.dimensionId, (dimensionScores.get(item.dimensionId) ?? 0) + item.score);
  }

  const dimensions = [...dimensionScores.entries()].map(([dimensionId, score]) => ({
    dimensionId,
    score,
    classification: classifyScore(score, rules, dimensionId),
  }));

  const redFlagHit = questions.some((question) => {
    if (!question.active || !question.isRedFlag) return false;
    return isAffirmative(byQuestion.get(question.id));
  });
  const totalScore = questions
    .filter((question) => question.active && !question.isRedFlag)
    .reduce((sum, question) => sum + scoreAnswer(question, byQuestion.get(question.id)), 0);
  const classification = redFlagHit ? "EN_RIESGO" : classifyScore(totalScore, rules, null);

  return { answerScores, dimensions, totalScore, classification, redFlagHit };
}

export function missingRequired(
  questions: QuestionWithOptions[],
  answers: AnswerInput[],
) {
  const byQuestion = new Map(answers.map((answer) => [answer.questionId, answer.value]));
  return questions.filter((question) => {
    if (!question.active || !question.required) return false;
    const value = byQuestion.get(question.id);
    if (value == null || value === "") return true;
    if (Array.isArray(value) && value.length === 0) return true;
    return false;
  });
}
