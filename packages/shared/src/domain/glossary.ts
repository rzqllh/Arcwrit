export const GLOSSARY = {
  BuildPack:
    "The canonical implementation-ready structured output representing a software project in Rangkai.",
  Blueprint:
    "The hierarchical tree containing Product, Modules, Features, and Subfeatures.",
  Product: "The root node of a project.",
  Module: "A major functional area within a product.",
  Feature: "A specific capability within a module.",
  Subfeature: "A granular detail or edge case within a feature.",
  FundingSource:
    "The account or usage mechanism paying for the AI generation (hosted vs. byok).",
  Refinement:
    "An AI mutation to the build pack that modifies a bounded section or approved impact set.",
  CanonicalID:
    "A stable UUID used across the system to identify elements consistently across revisions and exports.",
  DecisionState:
    "The confirmed, assumed, or unresolved status attached to a structured product decision.",
  EntitlementSlice:
    "One consecutive 30-day Pro usage period with an independent hosted Build Pack allowance.",
  UsageReservation:
    "An idempotent hosted-usage ledger entry held before a Build Pack or refinement is committed.",
  RevisionChangeSet:
    "The structured add, remove, rename, edit, and move operations expected between canonical revisions.",
} as const;
