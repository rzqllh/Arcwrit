import type { AdaptiveQuestion, ReadinessScore } from "@rangkai/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { QuestionCard } from "./question-card";
import { ReadinessSummary } from "./readiness-summary";

describe("QuestionCard & ReadinessSummary components", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  const sampleQuestion: AdaptiveQuestion = {
    id: "q-auth-strategy",
    topic: "scope_boundary",
    prompt: "Metode autentikasi apa yang digunakan?",
    whyItMatters: "Menentukan integrasi DB dan sesi pengguna.",
    answerType: "single_select",
    options: [
      {
        id: "opt-magic-link",
        label: "Magic Link & OAuth",
        whyRecommended: "UX lebih cepat tanpa password",
        recommended: true,
      },
      {
        id: "opt-password",
        label: "Email & Password tradisional",
        recommended: false,
      },
    ],
    allowSkip: true,
  };

  const sampleReadiness: ReadinessScore = {
    overall: 0.65,
    readyForGeneration: false,
    dimensions: [
      {
        dimension: "problem_user",
        score: 1.0,
        resolved: true,
        notes: "Target jelas",
      },
      {
        dimension: "scope_boundary",
        score: 0.5,
        resolved: false,
        notes: "Fitur auth belum final",
      },
    ],
    criticalGaps: ["scope_boundary"],
    unresolvedCount: 1,
  };

  // -------------------------------------------------------------------------
  // QuestionCard Tests
  // -------------------------------------------------------------------------

  it("renders prompt, topic, options, and recommended badges", () => {
    render(
      <QuestionCard
        question={sampleQuestion}
        sessionId="sess-1"
        isSubmitting={false}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText("Metode autentikasi apa yang digunakan?")).toBeDefined();
    expect(screen.getByText(/topik:\s*scope boundary/i)).toBeDefined();
    expect(screen.getByText("Magic Link & OAuth")).toBeDefined();
    expect(screen.getByText("Email & Password tradisional")).toBeDefined();
    expect(screen.getByText("Direkomendasikan")).toBeDefined();
  });

  it("toggles whyItMatters explanation when button is clicked", () => {
    render(
      <QuestionCard
        question={sampleQuestion}
        sessionId="sess-1"
        isSubmitting={false}
        onSubmit={vi.fn()}
      />,
    );

    const toggleBtn = screen.getByRole("button", { name: /kenapa ini penting/i });
    expect(screen.queryByText(/Menentukan integrasi DB dan sesi pengguna/i)).toBeNull();

    fireEvent.click(toggleBtn);
    expect(screen.getByText(/Menentukan integrasi DB dan sesi pengguna/i)).toBeDefined();
  });

  it("selects an option and submits answer with confirmed decision state", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <QuestionCard
        question={sampleQuestion}
        sessionId="sess-1"
        isSubmitting={false}
        onSubmit={onSubmit}
      />,
    );

    // Select option
    fireEvent.click(screen.getByText("Magic Link & OAuth"));

    // Click submit
    const submitBtn = screen.getByRole("button", { name: /simpan & lanjutkan/i });
    fireEvent.click(submitBtn);

    expect(onSubmit).toHaveBeenCalledWith({
      questionId: "q-auth-strategy",
      answer: {
        selectedOptionIds: ["opt-magic-link"],
        customText: null,
      },
      decisionState: "confirmed",
    });
  });

  it("triggers AI auto-choose with recommended option and sets decisionState to assumed", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <QuestionCard
        question={sampleQuestion}
        sessionId="sess-1"
        isSubmitting={false}
        onSubmit={onSubmit}
      />,
    );

    const aiBtn = screen.getByRole("button", { name: /biarkan ai pilih/i });
    fireEvent.click(aiBtn);

    expect(onSubmit).toHaveBeenCalledWith({
      questionId: "q-auth-strategy",
      answer: {
        selectedOptionIds: ["opt-magic-link"],
        customText: null,
      },
      decisionState: "assumed",
    });
  });

  it("triggers skip question when skip button is clicked", async () => {
    const onSkip = vi.fn().mockResolvedValue(undefined);

    render(
      <QuestionCard
        question={sampleQuestion}
        sessionId="sess-1"
        isSubmitting={false}
        onSubmit={vi.fn()}
        onSkip={onSkip}
      />,
    );

    const skipBtn = screen.getByRole("button", { name: /lewati pertanyaan/i });
    fireEvent.click(skipBtn);

    expect(onSkip).toHaveBeenCalled();
  });

  it("disables submit button and shows loading state while submitting", () => {
    render(
      <QuestionCard
        question={sampleQuestion}
        sessionId="sess-1"
        isSubmitting={true}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: /menyimpan\.\.\./i })).toBeDefined();
  });

  it("renders error message when error prop is provided", () => {
    render(
      <QuestionCard
        question={sampleQuestion}
        sessionId="sess-1"
        isSubmitting={false}
        onSubmit={vi.fn()}
        error="Server gagal memproses jawaban."
      />,
    );

    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.getByText("Server gagal memproses jawaban.")).toBeDefined();
  });

  // -------------------------------------------------------------------------
  // ReadinessSummary Tests
  // -------------------------------------------------------------------------

  it("renders overall readiness percentage and progress bar", () => {
    render(<ReadinessSummary readiness={sampleReadiness} />);

    expect(screen.getByText("Readiness Score: 65%")).toBeDefined();
    const progressbar = screen.getByRole("progressbar");
    expect(progressbar.getAttribute("aria-valuenow")).toBe("65");
  });

  it("toggles dimensions breakdown and unresolved decisions list", () => {
    render(
      <ReadinessSummary
        readiness={sampleReadiness}
        unresolvedDecisions={[
          {
            id: "dec-1",
            topic: "scope_boundary",
            prompt: "Pilihan gateway pembayaran",
            reason: "Menunggu jawaban user",
            createdAt: "2026-08-23T00:00:00.000Z",
          },
        ]}
      />,
    );

    // Toggle dimensions
    const dimToggle = screen.getByRole("button", { name: /buka rincian dimensi/i });
    fireEvent.click(dimToggle);

    expect(screen.getByText("Target Pengguna & Problem")).toBeDefined();
    expect(screen.getByText("Batasan Scope & MVP")).toBeDefined();

    // Toggle unresolved
    const unresToggle = screen.getByRole("button", { name: /lihat daftar/i });
    fireEvent.click(unresToggle);

    expect(screen.getByText("Pilihan gateway pembayaran")).toBeDefined();
    expect(screen.getByText(/Menunggu jawaban user/i)).toBeDefined();
  });

  it("calls onReview when review action button is clicked", () => {
    const onReview = vi.fn();
    render(
      <ReadinessSummary
        readiness={{ ...sampleReadiness, readyForGeneration: true, overall: 0.9 }}
        onReview={onReview}
      />,
    );

    expect(screen.getByText("Siap Generate")).toBeDefined();
    const reviewBtn = screen.getByRole("button", {
      name: /review & generate build pack/i,
    });
    fireEvent.click(reviewBtn);

    expect(onReview).toHaveBeenCalled();
  });
});
