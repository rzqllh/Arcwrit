import type {
  AdaptiveQuestion,
  AnswerInput,
  DecisionState,
} from "@rangkai/shared";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  CornerDownRight,
  HelpCircle,
  Loader2,
  Sparkles,
} from "lucide-react";
import React, { useEffect, useState } from "react";

import {
  clearDraftAnswer,
  getDraftAnswer,
  saveDraftAnswer,
} from "../../lib/builder-state";

export interface QuestionCardProps {
  question: AdaptiveQuestion | null;
  sessionId: string;
  isSubmitting: boolean;
  onSubmit: (input: {
    questionId: string;
    answer: AnswerInput;
    decisionState: DecisionState;
  }) => Promise<void>;
  onSkip?: () => Promise<void>;
  error?: string | null;
}

export function QuestionCard({
  question,
  sessionId,
  isSubmitting,
  onSubmit,
  onSkip,
  error,
}: QuestionCardProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customText, setCustomText] = useState("");
  const [showWhyItMatters, setShowWhyItMatters] = useState(false);
  const [showOtherInput, setShowOtherInput] = useState(false);

  // Restore draft when question changes
  useEffect(() => {
    if (!question) return;

    const draft = getDraftAnswer(sessionId, question.id);
    if (draft) {
      setSelectedIds(draft.selectedOptionIds ?? []);
      setCustomText(draft.customText ?? "");
      if (draft.customText) setShowOtherInput(true);
    } else {
      setSelectedIds([]);
      setCustomText("");
      setShowOtherInput(false);
    }
  }, [sessionId, question]);

  // Persist draft on changes
  function updateDraft(nextSelected: string[], nextText: string) {
    if (!question) return;
    saveDraftAnswer(sessionId, question.id, {
      selectedOptionIds: nextSelected,
      customText: nextText.trim() || undefined,
      decisionState: "confirmed",
    });
  }

  if (!question) {
    return (
      <div className="p-8 text-center bg-zinc-900 border border-zinc-800 rounded-xl shadow-lg">
        <div className="w-12 h-12 rounded-full bg-emerald-950/60 border border-emerald-800 flex items-center justify-center mx-auto mb-3 text-emerald-400">
          <Check className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-bold text-zinc-100 mb-1">
          Sesi Perencanaan Selesai
        </h2>
        <p className="text-sm text-zinc-400 max-w-md mx-auto">
          Semua pertanyaan penting telah dijawab. Blueprint siap untuk ditinjau dan diekspor.
        </p>
      </div>
    );
  }

  const isMulti = question.answerType === "multi_select";
  const isTextOnly = question.answerType === "text";
  const isWithOther = question.answerType === "single_select_with_other";

  function handleOptionToggle(optionId: string) {
    let next: string[];
    if (isMulti) {
      next = selectedIds.includes(optionId)
        ? selectedIds.filter((id) => id !== optionId)
        : [...selectedIds, optionId];
    } else {
      next = [optionId];
      if (optionId !== "other") {
        setShowOtherInput(false);
      }
    }
    setSelectedIds(next);
    updateDraft(next, customText);
  }

  function handleCustomTextChange(val: string) {
    setCustomText(val);
    updateDraft(selectedIds, val);
  }

  async function handleSubmit(decisionState: DecisionState = "confirmed") {
    if (!question || isSubmitting) return;

    const answer: AnswerInput = {
      selectedOptionIds: selectedIds.length > 0 ? selectedIds : undefined,
      customText: customText.trim() || null,
    };

    try {
      await onSubmit({
        questionId: question.id,
        answer,
        decisionState,
      });
      clearDraftAnswer(sessionId, question.id);
    } catch {
      // Draft preserved on error
    }
  }

  async function handleAiChoose() {
    if (!question || isSubmitting) return;
    const recommended = question.options.filter((o) => o.recommended);
    const recommendedIds =
      recommended.length > 0
        ? recommended.map((o) => o.id)
        : question.options.length > 0
          ? [question.options[0].id]
          : [];

    setSelectedIds(recommendedIds);
    await onSubmit({
      questionId: question.id,
      answer: {
        selectedOptionIds: recommendedIds.length > 0 ? recommendedIds : undefined,
        customText: null,
      },
      decisionState: "assumed",
    });
    clearDraftAnswer(sessionId, question.id);
  }

  async function handleSkip() {
    if (!question || isSubmitting) return;
    if (onSkip) {
      await onSkip();
    } else {
      await onSubmit({
        questionId: question.id,
        answer: { selectedOptionIds: [], customText: "Dilewati oleh pengguna" },
        decisionState: "unresolved",
      });
    }
    clearDraftAnswer(sessionId, question.id);
  }

  const hasAnswer =
    selectedIds.length > 0 || customText.trim().length > 0 || isTextOnly;

  return (
    <div
      aria-labelledby="question-prompt"
      className="p-6 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl space-y-5"
    >
      {/* Header Topic & Why it matters toggle */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded bg-violet-950/60 text-violet-300 border border-violet-800/80">
          Topik: {question.topic.replaceAll("_", " ")}
        </span>

        {question.whyItMatters ? (
          <button
            type="button"
            onClick={() => setShowWhyItMatters(!showWhyItMatters)}
            className="flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
            aria-expanded={showWhyItMatters}
          >
            <HelpCircle className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
            Kenapa ini penting?
            {showWhyItMatters ? (
              <ChevronUp className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {/* Why it matters accordion panel */}
      {showWhyItMatters && question.whyItMatters ? (
        <div className="p-3 bg-zinc-950/70 border border-zinc-800 rounded-lg text-xs text-zinc-300 space-y-1">
          <strong className="text-zinc-100 block">Dampak Keputusan:</strong>
          <p>{question.whyItMatters}</p>
        </div>
      ) : null}

      {/* Question Prompt */}
      <div>
        <h2
          id="question-prompt"
          className="text-lg sm:text-xl font-bold text-zinc-100 leading-snug"
        >
          {question.prompt}
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          {isMulti
            ? "Pilih satu atau beberapa opsi yang relevan."
            : isTextOnly
              ? "Tulis jawaban atau deskripsi secara bebas."
              : "Pilih opsi terbaik untuk arsitektur produk Anda."}
        </p>
      </div>

      {/* Options List */}
      {!isTextOnly && question.options.length > 0 ? (
        <div
          role={isMulti ? "group" : "radiogroup"}
          aria-label="Pilihan jawaban"
          className="space-y-2.5"
        >
          {question.options.map((option) => {
            const isSelected = selectedIds.includes(option.id);
            return (
              <div
                key={option.id}
                role={isMulti ? "checkbox" : "radio"}
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => handleOptionToggle(option.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleOptionToggle(option.id);
                  }
                }}
                className={`p-3.5 rounded-lg border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  isSelected
                    ? "bg-violet-950/30 border-violet-500 text-zinc-100 ring-1 ring-violet-500"
                    : "bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800/40"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{option.label}</span>
                    {option.recommended ? (
                      <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-700">
                        <Sparkles className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                        Direkomendasikan
                      </span>
                    ) : null}
                  </div>
                  {option.whyRecommended ? (
                    <p className="text-xs text-zinc-400 mt-1">
                      {option.whyRecommended}
                    </p>
                  ) : null}
                </div>

                <div
                  className={`w-4 h-4 mt-0.5 rounded flex items-center justify-center border ${
                    isSelected
                      ? "bg-violet-500 border-violet-500 text-white"
                      : "border-zinc-600 bg-zinc-900"
                  } ${!isMulti ? "!rounded-full" : ""}`}
                >
                  {isSelected ? (
                    <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                  ) : null}
                </div>
              </div>
            );
          })}

          {isWithOther ? (
            <div className="pt-1">
              {!showOtherInput ? (
                <button
                  type="button"
                  onClick={() => setShowOtherInput(true)}
                  className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1 font-medium transition-colors"
                >
                  <CornerDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                  Opsi lain / Tambah catatan kustom
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Free text input (if text only or other expanded) */}
      {isTextOnly || showOtherInput ? (
        <div>
          <label
            htmlFor="custom-answer-input"
            className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-1.5"
          >
            {isTextOnly ? "Jawaban Anda" : "Catatan atau Kustomisasi Opsi"}
          </label>
          <textarea
            id="custom-answer-input"
            rows={3}
            value={customText}
            onChange={(e) => handleCustomTextChange(e.target.value)}
            placeholder="Tuliskan spesifikasi, batasan, atau integrasi yang diinginkan..."
            className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-700 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
          />
        </div>
      ) : null}

      {/* Error notification */}
      {error ? (
        <div
          role="alert"
          className="p-3.5 bg-rose-950/40 border border-rose-800/80 rounded-xl space-y-1.5 text-xs text-rose-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span className="font-medium">
              {error.includes("schema validation") || error.includes("Errors:")
                ? "Format pembaruan struktur sedang diselaraskan. Jawaban Anda tetap tersimpan."
                : error}
            </span>
          </div>
          {error.includes("Errors:") ? (
            <details className="text-[11px] text-rose-300/70 ml-6 cursor-pointer">
              <summary className="hover:text-rose-200">Lihat rincian teknis</summary>
              <pre className="mt-1 p-2 bg-black/40 rounded border border-rose-900/40 text-[10px] font-mono whitespace-pre-wrap max-h-24 overflow-y-auto text-rose-300/90">
                {error}
              </pre>
            </details>
          ) : null}
        </div>
      ) : null}

      {/* Action Footer */}
      <div className="pt-4 border-t border-zinc-800 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          {question.allowSkip ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSkip}
              className="px-3 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50"
            >
              Lewati Pertanyaan
            </button>
          ) : null}

          {question.options.some((o) => o.recommended) ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleAiChoose}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-300 bg-amber-950/40 hover:bg-amber-950/80 border border-amber-700/60 rounded-lg transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              Biarkan AI Pilih
            </button>
          ) : null}
        </div>

        <button
          type="button"
          disabled={isSubmitting || !hasAnswer}
          onClick={() => handleSubmit("confirmed")}
          className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm rounded-lg transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Menyimpan...
            </>
          ) : (
            <>
              Simpan & Lanjutkan
              <Check className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
