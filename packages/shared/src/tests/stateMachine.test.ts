import { describe, it, expect } from "vitest";
import {
  validateProjectTransition,
  validatePlanningSessionTransition,
  validateUsageLedgerTransition,
  type PlanningSessionStatus,
  type ProjectStatus,
  type UsageLedgerStatus,
} from "../domain/stateMachine";

const projectStatuses: readonly ProjectStatus[] = [
  "draft",
  "planning",
  "ready",
  "archived",
];
const projectTransitionMatrix: Readonly<
  Record<ProjectStatus, readonly ProjectStatus[]>
> = {
  draft: ["planning", "archived"],
  planning: ["ready", "archived"],
  ready: ["planning", "archived"],
  archived: [],
};

const sessionStatuses: readonly PlanningSessionStatus[] = [
  "active",
  "ready",
  "finalizing",
  "completed",
  "abandoned",
  "failed",
];
const sessionTransitionMatrix: Readonly<
  Record<PlanningSessionStatus, readonly PlanningSessionStatus[]>
> = {
  active: ["ready", "abandoned", "failed"],
  ready: ["active", "finalizing", "abandoned"],
  finalizing: ["completed", "failed"],
  failed: ["active"],
  completed: [],
  abandoned: [],
};

const ledgerStatuses: readonly UsageLedgerStatus[] = [
  "reserved",
  "committed",
  "released",
];
const ledgerTransitionMatrix: Readonly<
  Record<UsageLedgerStatus, readonly UsageLedgerStatus[]>
> = {
  reserved: ["committed", "released"],
  committed: [],
  released: [],
};

describe("State Machine Transitions", () => {
  describe("Project Lifecycle", () => {
    it("matches every ordinary source and target state pair", () => {
      for (const current of projectStatuses) {
        for (const next of projectStatuses) {
          expect(validateProjectTransition(current, next)).toBe(
            projectTransitionMatrix[current].includes(next),
          );
        }
      }
    });

    it("restores archived projects only to the recorded non-archived state", () => {
      for (const statusBeforeArchive of projectStatuses) {
        for (const next of projectStatuses) {
          expect(
            validateProjectTransition("archived", next, statusBeforeArchive),
          ).toBe(
            statusBeforeArchive !== "archived" && next === statusBeforeArchive,
          );
        }
      }
    });

    it("allows valid project transitions", () => {
      expect(validateProjectTransition("draft", "planning")).toBe(true);
      expect(validateProjectTransition("planning", "ready")).toBe(true);
      expect(validateProjectTransition("ready", "planning")).toBe(true);
      expect(validateProjectTransition("ready", "archived")).toBe(true);
      expect(validateProjectTransition("archived", "ready", "ready")).toBe(
        true,
      );
      expect(validateProjectTransition("archived", "draft", "draft")).toBe(
        true,
      );
    });

    it("rejects invalid project transitions", () => {
      expect(validateProjectTransition("draft", "ready")).toBe(false);
      expect(validateProjectTransition("archived", "planning", "ready")).toBe(
        false,
      );
      expect(
        validateProjectTransition("archived", "archived", "archived"),
      ).toBe(false);
    });
  });

  describe("Planning Session Lifecycle", () => {
    it("matches every source and target state pair", () => {
      for (const current of sessionStatuses) {
        for (const next of sessionStatuses) {
          expect(validatePlanningSessionTransition(current, next)).toBe(
            sessionTransitionMatrix[current].includes(next),
          );
        }
      }
    });

    it("allows valid session transitions", () => {
      expect(validatePlanningSessionTransition("active", "ready")).toBe(true);
      expect(validatePlanningSessionTransition("ready", "finalizing")).toBe(
        true,
      );
      expect(validatePlanningSessionTransition("finalizing", "completed")).toBe(
        true,
      );
      expect(validatePlanningSessionTransition("failed", "active")).toBe(true);
    });

    it("enforces terminal states", () => {
      expect(validatePlanningSessionTransition("completed", "active")).toBe(
        false,
      );
      expect(validatePlanningSessionTransition("abandoned", "ready")).toBe(
        false,
      );
    });
  });

  describe("Usage Ledger Lifecycle", () => {
    it("matches every source and target state pair", () => {
      for (const current of ledgerStatuses) {
        for (const next of ledgerStatuses) {
          expect(validateUsageLedgerTransition(current, next)).toBe(
            ledgerTransitionMatrix[current].includes(next),
          );
        }
      }
    });

    it("allows valid usage transitions", () => {
      expect(validateUsageLedgerTransition("reserved", "committed")).toBe(true);
      expect(validateUsageLedgerTransition("reserved", "released")).toBe(true);
    });

    it("rejects invalid usage transitions", () => {
      expect(validateUsageLedgerTransition("committed", "released")).toBe(
        false,
      );
      expect(validateUsageLedgerTransition("released", "committed")).toBe(
        false,
      );
    });
  });
});
