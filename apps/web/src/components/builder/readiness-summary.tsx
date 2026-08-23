import type { ReadinessScore, UnresolvedDecision } from "@rangkai/shared";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
} from "lucide-react";
import React, { useState } from "react";

export interface ReadinessSummaryProps {
  readiness: ReadinessScore;
  unresolvedDecisions?: UnresolvedDecision[];
  onReview?: () => void;
  isReviewing?: boolean;
}

export function ReadinessSummary({
  readiness,
  unresolvedDecisions = [],
  onReview,
  isReviewing = false,
}: ReadinessSummaryProps) {
  const [showDimensions, setShowDimensions] = useState(false);
  const [showUnresolved, setShowUnresolved] = useState(false);

  const percentage = Math.round(readiness.overall * 100);

  const dimensionLabels: Record<string, string> = {
    problem_user: "Target Pengguna & Problem",
    first_success: "First Success Experience",
    scope_boundary: "Batasan Scope & MVP",
    business_rules: "Logika Bisnis & Edge Cases",
    technical_stack: "Stack & Integrasi Teknis",
    data_entities: "Model Data & Relasi",
  };

  return (
    <div
      aria-labelledby="readiness-heading"
      className="p-5 bg-zinc-900 border border-zinc-800 rounded-xl shadow-lg space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-bold tracking-wider uppercase text-zinc-400">
            Kesiapan Spesifikasi
          </span>
          <h3
            id="readiness-heading"
            className="text-base font-bold text-zinc-100 flex items-center gap-2"
          >
            Readiness Score: {percentage}%
            {readiness.readyForGeneration ? (
              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                Siap Generate
              </span>
            ) : null}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setShowDimensions(!showDimensions)}
          className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1 transition-colors"
          aria-expanded={showDimensions}
          aria-label={showDimensions ? "Tutup rincian dimensi" : "Buka rincian dimensi"}
        >
          {showDimensions ? "Tutup Rincian" : "Lihat Rincian"}
          {showDimensions ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Progress Bar */}
      <div
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Kesiapan Blueprint Keseluruhan"
        className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800"
      >
        <div
          className={`h-full transition-all duration-500 rounded-full ${
            readiness.readyForGeneration
              ? "bg-emerald-500 shadow-sm shadow-emerald-500/50"
              : percentage >= 50
                ? "bg-violet-500"
                : "bg-amber-500"
          }`}
          style={{ width: `${Math.min(100, Math.max(5, percentage))}%` }}
        />
      </div>

      {/* Dimension breakdown */}
      {showDimensions && readiness.dimensions && readiness.dimensions.length > 0 ? (
        <div className="pt-2 border-t border-zinc-800/80 space-y-2">
          <span className="text-xs font-semibold text-zinc-300 block mb-1">
            Status Per Dimensi:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {readiness.dimensions.map((dim) => {
              const label = dimensionLabels[dim.dimension] || dim.dimension;
              const dimPct = Math.round(dim.score * 100);
              return (
                <div
                  key={dim.dimension}
                  className="p-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs flex items-center justify-between gap-2"
                >
                  <span className="text-zinc-300 truncate font-medium">
                    {label}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-zinc-400">{dimPct}%</span>
                    {dim.resolved ? (
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-emerald-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <Clock
                        className="w-3.5 h-3.5 text-amber-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Critical Gaps & Unresolved Decisions */}
      {unresolvedDecisions.length > 0 ? (
        <div className="p-3 bg-amber-950/20 border border-amber-800/40 rounded-lg text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              {unresolvedDecisions.length} Keputusan Belum Selesai
            </span>
            <button
              type="button"
              onClick={() => setShowUnresolved(!showUnresolved)}
              className="text-amber-400 hover:underline text-[11px]"
            >
              {showUnresolved ? "Sembunyikan" : "Lihat Daftar"}
            </button>
          </div>

          {showUnresolved ? (
            <ul className="space-y-1 pt-1 text-zinc-300 list-disc list-inside">
              {unresolvedDecisions.map((dec) => (
                <li key={dec.id} className="text-zinc-300">
                  <span className="text-zinc-200 font-medium">{dec.prompt}</span>
                  {dec.reason ? (
                    <span className="text-zinc-400 block ml-4 text-[11px]">
                      — {dec.reason}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* Review & Generate Action */}
      {onReview ? (
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            disabled={isReviewing}
            onClick={onReview}
            className={`w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              readiness.readyForGeneration
                ? "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-md"
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            {readiness.readyForGeneration
              ? "Review & Generate Build Pack"
              : "Ringkasan Review & Kesiapan"}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
