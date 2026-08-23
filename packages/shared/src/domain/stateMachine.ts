export type ProjectStatus = "draft" | "planning" | "ready" | "archived";

export const projectTransitions: Readonly<
  Record<ProjectStatus, readonly ProjectStatus[]>
> = {
  draft: ["planning", "archived"],
  planning: ["ready", "archived"],
  ready: ["planning", "archived"],
  archived: [],
};

export function validateProjectTransition(
  current: ProjectStatus,
  next: ProjectStatus,
  statusBeforeArchive?: ProjectStatus,
): boolean {
  if (current === "archived") {
    return (
      statusBeforeArchive !== undefined &&
      statusBeforeArchive !== "archived" &&
      next === statusBeforeArchive
    );
  }
  return projectTransitions[current].includes(next);
}

export type PlanningSessionStatus =
  "active" | "ready" | "finalizing" | "completed" | "abandoned" | "failed";

export const planningSessionTransitions: Readonly<
  Record<PlanningSessionStatus, readonly PlanningSessionStatus[]>
> = {
  active: ["ready", "abandoned", "failed"],
  ready: ["active", "finalizing", "abandoned"],
  finalizing: ["completed", "failed"],
  failed: ["active"],
  completed: [],
  abandoned: [],
};

export function validatePlanningSessionTransition(
  current: PlanningSessionStatus,
  next: PlanningSessionStatus,
): boolean {
  return planningSessionTransitions[current].includes(next);
}

export type UsageLedgerStatus = "reserved" | "committed" | "released";

export const usageLedgerTransitions: Readonly<
  Record<UsageLedgerStatus, readonly UsageLedgerStatus[]>
> = {
  reserved: ["committed", "released"],
  committed: [],
  released: [],
};

export function validateUsageLedgerTransition(
  current: UsageLedgerStatus,
  next: UsageLedgerStatus,
): boolean {
  return usageLedgerTransitions[current].includes(next);
}
