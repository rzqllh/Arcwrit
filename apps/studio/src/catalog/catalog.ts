export interface CatalogQuestion {
  readonly id: string;
  readonly title: string;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly example: string;
}

export interface CatalogTemplate {
  readonly key: string;
  readonly file: string;
  readonly name: string;
  readonly group: number;
  readonly desc: string;
  readonly core: boolean;
  readonly qs: readonly CatalogQuestion[];
}

export const catalog: readonly CatalogTemplate[] = [
  {
    "key": "brief",
    "file": "BRIEF.md",
    "name": "Project brief",
    "group": 0,
    "desc": "Problem, audience, desired outcome",
    "core": true,
    "qs": [
      {
        "id": "brief-1",
        "title": "Problem",
        "prompt": "What problem does this project solve?",
        "options": [],
        "example": "Client feedback arrives in too many channels; decisions get lost."
      },
      {
        "id": "brief-2",
        "title": "Audience",
        "prompt": "Who experiences this problem?",
        "options": [],
        "example": "Independent designers working with small client teams."
      },
      {
        "id": "brief-3",
        "title": "Outcome",
        "prompt": "What should become easier after using it?",
        "options": [],
        "example": "Turn a comment into a clear revision in under a minute."
      }
    ]
  },
  {
    "key": "research",
    "file": "RESEARCH.md",
    "name": "Research & evidence",
    "group": 0,
    "desc": "Evidence, alternatives, assumptions",
    "core": false,
    "qs": [
      {
        "id": "research-1",
        "title": "Evidence",
        "prompt": "What evidence supports the problem?",
        "options": [],
        "example": "Interviews with five designers and examples of scattered feedback threads."
      },
      {
        "id": "research-2",
        "title": "Alternatives",
        "prompt": "What existing products or approaches should we compare?",
        "options": [],
        "example": "Compare a notes app, a task board and a dedicated feedback tool."
      },
      {
        "id": "research-3",
        "title": "Open questions",
        "prompt": "What still needs validation?",
        "options": [],
        "example": "Will users prefer manual entry or a shared client link?"
      }
    ]
  },
  {
    "key": "business",
    "file": "BUSINESS-CASE.md",
    "name": "Business case",
    "group": 0,
    "desc": "Value, operating costs and feasibility",
    "core": false,
    "qs": [
      {
        "id": "business-1",
        "title": "Value",
        "prompt": "What value will the project deliver?",
        "options": [],
        "example": "Reduce time spent sorting revisions and repeating status updates."
      },
      {
        "id": "business-2",
        "title": "Constraints",
        "prompt": "What budget or time limits apply?",
        "options": [],
        "example": "Use existing free hosting; spend no more than two weeks on MVP."
      },
      {
        "id": "business-3",
        "title": "Decision",
        "prompt": "What evidence would justify proceeding?",
        "options": [],
        "example": "Users can complete a real project without returning to spreadsheets."
      }
    ]
  },
  {
    "key": "personas",
    "file": "PERSONAS.md",
    "name": "Audience & jobs",
    "group": 0,
    "desc": "User needs and context",
    "core": false,
    "qs": [
      {
        "id": "personas-1",
        "title": "Users",
        "prompt": "Who are the main users?",
        "options": [],
        "example": "Freelance designers and studio owners who manage reviews."
      },
      {
        "id": "personas-2",
        "title": "Jobs",
        "prompt": "What are they trying to accomplish?",
        "options": [],
        "example": "Capture feedback, prioritize revisions and confirm approvals."
      },
      {
        "id": "personas-3",
        "title": "Constraints",
        "prompt": "What context affects their experience?",
        "options": [],
        "example": "They often work on a phone between meetings."
      }
    ]
  },
  {
    "key": "prd",
    "file": "PRD.md",
    "name": "Product requirements",
    "group": 1,
    "desc": "Goals, requirements, scope and acceptance",
    "core": true,
    "qs": [
      {
        "id": "prd-1",
        "title": "Problem",
        "prompt": "What outcome is the product responsible for?",
        "options": [],
        "example": "Designers can turn unstructured feedback into trackable revisions."
      },
      {
        "id": "prd-2",
        "title": "Audience",
        "prompt": "Who will use this product and in what context?",
        "options": [],
        "example": "Freelance designers using a phone or desktop during client reviews."
      },
      {
        "id": "prd-3",
        "title": "Product scope",
        "prompt": "Which capability must the first version deliver?",
        "options": [
          "One primary workflow",
          "Several related workflows",
          "Full platform"
        ],
        "example": "One primary workflow: capture → assign → approve a revision."
      },
      {
        "id": "prd-4",
        "title": "Out of scope",
        "prompt": "What explicitly belongs outside this release?",
        "options": [],
        "example": "Team chat, billing and AI categorization are out of scope."
      },
      {
        "id": "prd-5",
        "title": "Acceptance criteria",
        "prompt": "How will users and developers know the first version is successful?",
        "options": [],
        "example": "Create a revision, update its state, and retrieve it after refreshing."
      }
    ]
  },
  {
    "key": "flow",
    "file": "APP-FLOW.md",
    "name": "App flow",
    "group": 1,
    "desc": "User journeys, routes and state transitions",
    "core": true,
    "qs": [
      {
        "id": "flow-1",
        "title": "Entry",
        "prompt": "Where should a user begin?",
        "options": [
          "Home / dashboard",
          "Guided onboarding",
          "Direct task entry"
        ],
        "example": "Direct task entry: open the last active workspace."
      },
      {
        "id": "flow-2",
        "title": "Core journey",
        "prompt": "Describe the main flow from start to outcome.",
        "options": [],
        "example": "Select a project → add feedback → convert to revision → mark done."
      },
      {
        "id": "flow-3",
        "title": "Recovery",
        "prompt": "What happens when data is missing, a task fails, or the user returns?",
        "options": [],
        "example": "Keep typed input after a failed save; show Retry without losing state."
      }
    ]
  },
  {
    "key": "design",
    "file": "DESIGN.md",
    "name": "Visual design & tokens",
    "group": 1,
    "desc": "Typography, color, layout and components",
    "core": true,
    "qs": [
      {
        "id": "design-1",
        "title": "Visual direction",
        "prompt": "How should the product feel?",
        "options": [
          "Editorial and precise",
          "Quiet native workspace",
          "Expressive and playful"
        ],
        "example": "Quiet native workspace with crisp typography and restrained accents."
      },
      {
        "id": "design-2",
        "title": "Visual hierarchy",
        "prompt": "What should get the strongest visual attention?",
        "options": [],
        "example": "The active task and next action are primary; metadata is secondary."
      },
      {
        "id": "design-3",
        "title": "System rules",
        "prompt": "How should color, typography, spacing and component states behave?",
        "options": [],
        "example": "Use a 4px spacing base, readable type, semantic colors and focus states."
      },
      {
        "id": "design-4",
        "title": "Responsive behavior",
        "prompt": "How should the same experience adapt across devices?",
        "options": [
          "Mobile-first with expanded desktop panels",
          "Desktop workspace with mobile navigation",
          "Shared responsive canvas"
        ],
        "example": "Mobile bottom navigation and desktop sidebar point to the same routes."
      }
    ]
  },
  {
    "key": "experience",
    "file": "EXPERIENCE.md",
    "name": "Experience specification",
    "group": 1,
    "desc": "Behavior, feedback, motion and accessibility",
    "core": false,
    "qs": [
      {
        "id": "experience-1",
        "title": "Interaction",
        "prompt": "What actions must be direct and predictable?",
        "options": [],
        "example": "Tap a revision to open detail; explicit actions update status."
      },
      {
        "id": "experience-2",
        "title": "States",
        "prompt": "How should loading, empty, error and recovery states behave?",
        "options": [],
        "example": "Inline skeleton, useful empty state, retryable error and preserved inputs."
      },
      {
        "id": "experience-3",
        "title": "Accessibility",
        "prompt": "What keyboard, touch and motion constraints apply?",
        "options": [],
        "example": "All critical controls keyboard-accessible; reduced motion supported."
      }
    ]
  },
  {
    "key": "stories",
    "file": "USER-STORIES.md",
    "name": "User stories & acceptance",
    "group": 1,
    "desc": "Capabilities, scenarios and priorities",
    "core": false,
    "qs": [
      {
        "id": "stories-1",
        "title": "Stories",
        "prompt": "What capabilities should be expressed as user stories?",
        "options": [],
        "example": "As a designer, I want to capture client feedback so nothing is forgotten."
      },
      {
        "id": "stories-2",
        "title": "Scenario",
        "prompt": "Give an example of a successful user action.",
        "options": [],
        "example": "Given an open project, when I add a note, then it appears in the list."
      },
      {
        "id": "stories-3",
        "title": "Priority",
        "prompt": "Which story is essential for the first release?",
        "options": [],
        "example": "Capture and review a note before adding collaboration features."
      }
    ]
  },
  {
    "key": "screens",
    "file": "SCREEN-INVENTORY.md",
    "name": "Screen inventory",
    "group": 1,
    "desc": "Screens, routes and available actions",
    "core": false,
    "qs": [
      {
        "id": "screens-1",
        "title": "Screens",
        "prompt": "Which main screens exist?",
        "options": [],
        "example": "Project list, project workspace, revision detail, settings."
      },
      {
        "id": "screens-2",
        "title": "Navigation",
        "prompt": "How are screens related?",
        "options": [],
        "example": "Project list opens a workspace; detail back returns to the same list."
      },
      {
        "id": "screens-3",
        "title": "States",
        "prompt": "Which screens have special states or access requirements?",
        "options": [],
        "example": "Empty project, failed save, read-only view and archived project."
      }
    ]
  },
  {
    "key": "content",
    "file": "CONTENT-STYLE.md",
    "name": "Content & UX writing",
    "group": 1,
    "desc": "Voice, labels and interface messages",
    "core": false,
    "qs": [
      {
        "id": "content-1",
        "title": "Voice",
        "prompt": "What should the writing sound like?",
        "options": [],
        "example": "Short, direct, helpful; no engineering terminology in user-facing copy."
      },
      {
        "id": "content-2",
        "title": "Terms",
        "prompt": "Which terms should be consistent across the product?",
        "options": [],
        "example": "Use Revision consistently instead of task, ticket or change."
      },
      {
        "id": "content-3",
        "title": "Messages",
        "prompt": "How should errors and confirmations be expressed?",
        "options": [],
        "example": "“Could not save. Your changes are still here. Try again.”"
      }
    ]
  },
  {
    "key": "a11y",
    "file": "ACCESSIBILITY.md",
    "name": "Accessibility",
    "group": 1,
    "desc": "Usability requirements and verification",
    "core": false,
    "qs": [
      {
        "id": "a11y-1",
        "title": "Users",
        "prompt": "What accessibility needs should be supported?",
        "options": [],
        "example": "Keyboard users, screen-reader users, users with reduced motion."
      },
      {
        "id": "a11y-2",
        "title": "Requirements",
        "prompt": "What standards and checks should apply?",
        "options": [
          "WCAG 2.2 AA",
          "Platform accessibility guidance",
          "Define project-specific needs"
        ],
        "example": "WCAG 2.2 AA for the core reading and editing flows."
      },
      {
        "id": "a11y-3",
        "title": "Verification",
        "prompt": "How will keyboard, focus, contrast and assistive technology be verified?",
        "options": [],
        "example": "Measure contrast, use keyboard-only flows, check focus and reflow."
      }
    ]
  },
  {
    "key": "arch",
    "file": "ARCHITECTURE.md",
    "name": "Architecture",
    "group": 2,
    "desc": "System boundaries, runtime and integrations",
    "core": true,
    "qs": [
      {
        "id": "arch-1",
        "title": "Platform",
        "prompt": "What kind of product is being built?",
        "options": [
          "Static / local-first web",
          "Full-stack web",
          "Native mobile",
          "CLI / backend service"
        ],
        "example": "Local-first web app for the first release."
      },
      {
        "id": "arch-2",
        "title": "Boundaries",
        "prompt": "Which parts own interface, logic, data, and integrations?",
        "options": [],
        "example": "UI owns presentation; domain services own rules; storage owns persistence."
      },
      {
        "id": "arch-3",
        "title": "Runtime",
        "prompt": "How should requests, data and failures move between these parts?",
        "options": [],
        "example": "User action updates local state, validates, saves, then reports success."
      },
      {
        "id": "arch-4",
        "title": "Constraints",
        "prompt": "What technical or hosting constraints are non-negotiable?",
        "options": [],
        "example": "Free hosting, no backend for the prototype, no secrets in the browser."
      }
    ]
  },
  {
    "key": "db",
    "file": "DB-SCHEMA.md",
    "name": "Database schema",
    "group": 2,
    "desc": "Entities, relationships and data constraints",
    "core": true,
    "qs": [
      {
        "id": "db-1",
        "title": "Storage",
        "prompt": "What data needs to persist?",
        "options": [
          "No persistent database",
          "Device-local persistence",
          "Hosted database",
          "Undecided"
        ],
        "example": "Persist projects, feedback notes and revision records on-device."
      },
      {
        "id": "db-2",
        "title": "Entities",
        "prompt": "What main entities, fields and relationships exist?",
        "options": [],
        "example": "Project has many revisions; each revision has id, title, status, and createdAt."
      },
      {
        "id": "db-3",
        "title": "Ownership",
        "prompt": "Who owns records and who may read or change them?",
        "options": [],
        "example": "Only the project owner may edit records."
      },
      {
        "id": "db-4",
        "title": "Lifecycle",
        "prompt": "How should retention, migration and deletion work?",
        "options": [],
        "example": "Export before migrations; retain data until the user deletes it."
      }
    ]
  },
  {
    "key": "api",
    "file": "API.md",
    "name": "API contracts",
    "group": 2,
    "desc": "Endpoints, operations, request/response rules",
    "core": false,
    "qs": [
      {
        "id": "api-1",
        "title": "Interfaces",
        "prompt": "Which client/server or external interfaces are needed?",
        "options": [
          "No API required",
          "REST API",
          "GraphQL",
          "Other / undecided"
        ],
        "example": "A REST API only if synchronization is added."
      },
      {
        "id": "api-2",
        "title": "Operations",
        "prompt": "List the main operations and their intended results.",
        "options": [],
        "example": "GET projects; POST feedback; PATCH revision status."
      },
      {
        "id": "api-3",
        "title": "Contracts",
        "prompt": "What inputs, outputs, validation, and errors belong in each contract?",
        "options": [],
        "example": "Validate title and status; return typed response and readable error."
      }
    ]
  },
  {
    "key": "stack",
    "file": "TECH-STACK.md",
    "name": "Technology stack",
    "group": 2,
    "desc": "Frameworks, providers and tradeoffs",
    "core": false,
    "qs": [
      {
        "id": "stack-1",
        "title": "Frontend",
        "prompt": "Which frontend or client technology is preferred?",
        "options": [
          "No frontend",
          "React / Next.js",
          "Vue / Nuxt",
          "Platform-native",
          "Undecided"
        ],
        "example": "React with a static Vite build."
      },
      {
        "id": "stack-2",
        "title": "Backend",
        "prompt": "Which backend and data technology is preferred?",
        "options": [],
        "example": "IndexedDB / local storage for prototype; hosted database only if needed."
      },
      {
        "id": "stack-3",
        "title": "Rationale",
        "prompt": "Why are these choices suitable? What constraints should be honored?",
        "options": [],
        "example": "Keep dependencies and hosting cost low; use documented, standard APIs."
      }
    ]
  },
  {
    "key": "auth",
    "file": "AUTH.md",
    "name": "Authentication & authorization",
    "group": 2,
    "desc": "Identity, roles and permissions",
    "core": false,
    "qs": [
      {
        "id": "auth-1",
        "title": "Identity",
        "prompt": "How should users access the product?",
        "options": [
          "No login",
          "Email / identity provider",
          "Organization login",
          "Undecided"
        ],
        "example": "No account for local-first MVP."
      },
      {
        "id": "auth-2",
        "title": "Roles",
        "prompt": "What roles and permissions exist?",
        "options": [],
        "example": "Owner only; later collaborator permissions need separate requirements."
      },
      {
        "id": "auth-3",
        "title": "Sessions",
        "prompt": "How should sign-in, recovery, sign-out and access changes behave?",
        "options": [],
        "example": "Provide explicit sign-out and predictable recovery if sign-in is added."
      }
    ]
  },
  {
    "key": "integrations",
    "file": "INTEGRATIONS.md",
    "name": "External integrations",
    "group": 2,
    "desc": "Providers, dependencies and fallback boundaries",
    "core": false,
    "qs": [
      {
        "id": "integrations-1",
        "title": "Providers",
        "prompt": "Which services must the app integrate with?",
        "options": [],
        "example": "Optional cloud storage provider for file sharing."
      },
      {
        "id": "integrations-2",
        "title": "Contracts",
        "prompt": "What information is exchanged, with what permissions?",
        "options": [],
        "example": "Send only selected file metadata with scoped consent."
      },
      {
        "id": "integrations-3",
        "title": "Fallback",
        "prompt": "What should happen when a service is unavailable?",
        "options": [],
        "example": "Keep the workspace usable offline; show unavailable integration status."
      }
    ]
  },
  {
    "key": "state",
    "file": "STATE-MODEL.md",
    "name": "State & data flow",
    "group": 2,
    "desc": "State ownership and transitions",
    "core": false,
    "qs": [
      {
        "id": "state-1",
        "title": "State",
        "prompt": "What state is local, shared, or server-owned?",
        "options": [],
        "example": "Selection and editor state are local; persisted documents belong to project."
      },
      {
        "id": "state-2",
        "title": "Transitions",
        "prompt": "When do state changes happen?",
        "options": [],
        "example": "Draft → approved → reopened when edited."
      },
      {
        "id": "state-3",
        "title": "Consistency",
        "prompt": "How should pending, stale and failed changes be reconciled?",
        "options": [],
        "example": "Keep last saved version; failed saves do not discard the draft."
      }
    ]
  },
  {
    "key": "adr",
    "file": "ADR.md",
    "name": "Architecture decision records",
    "group": 2,
    "desc": "Options, rationale and consequences",
    "core": false,
    "qs": [
      {
        "id": "adr-1",
        "title": "Decision",
        "prompt": "What decision needs to be made?",
        "options": [],
        "example": "Choose whether to use device-local storage or cloud sync."
      },
      {
        "id": "adr-2",
        "title": "Alternatives",
        "prompt": "Which options are feasible and what are their tradeoffs?",
        "options": [],
        "example": "Local storage is simpler; cloud sync supports multiple devices but requires auth."
      },
      {
        "id": "adr-3",
        "title": "Status",
        "prompt": "What is the current decision?",
        "options": [
          "Open / pending evidence",
          "Proposed",
          "Accepted by owner"
        ],
        "example": "Open until cross-device use becomes a demonstrated need."
      }
    ]
  },
  {
    "key": "migration",
    "file": "MIGRATION.md",
    "name": "Migration & compatibility",
    "group": 2,
    "desc": "Changeover, existing data and rollback",
    "core": false,
    "qs": [
      {
        "id": "migration-1",
        "title": "Current state",
        "prompt": "What must remain compatible?",
        "options": [],
        "example": "Existing IDs and document content must remain readable."
      },
      {
        "id": "migration-2",
        "title": "Transition",
        "prompt": "How should the migration be staged?",
        "options": [],
        "example": "Create backup, test on a copy, migrate in stages."
      },
      {
        "id": "migration-3",
        "title": "Rollback",
        "prompt": "What evidence is needed before and after rollback?",
        "options": [],
        "example": "Restore the previous schema and verify a representative sample."
      }
    ]
  },
  {
    "key": "security",
    "file": "SECURITY.md",
    "name": "Security requirements",
    "group": 3,
    "desc": "Defensive controls and verification",
    "core": false,
    "qs": [
      {
        "id": "security-1",
        "title": "Assets",
        "prompt": "Which data and actions require protection?",
        "options": [],
        "example": "Private project notes and edit permissions."
      },
      {
        "id": "security-2",
        "title": "Controls",
        "prompt": "What access, validation and secret-handling requirements apply?",
        "options": [],
        "example": "Validate inputs and enforce record ownership; never embed secrets."
      },
      {
        "id": "security-3",
        "title": "Verification",
        "prompt": "What safe checks will confirm the controls work?",
        "options": [],
        "example": "Check allowed/denied access with authorized test accounts."
      }
    ]
  },
  {
    "key": "privacy",
    "file": "PRIVACY.md",
    "name": "Privacy & data handling",
    "group": 3,
    "desc": "Personal data, purpose, retention and consent",
    "core": false,
    "qs": [
      {
        "id": "privacy-1",
        "title": "Data",
        "prompt": "What personal or sensitive data is collected?",
        "options": [],
        "example": "Names and optional client feedback, only when entered."
      },
      {
        "id": "privacy-2",
        "title": "Purpose",
        "prompt": "Why is it collected and who can access it?",
        "options": [],
        "example": "Use data to organize revisions; no sharing without explicit choice."
      },
      {
        "id": "privacy-3",
        "title": "Rights",
        "prompt": "How can users access, export or delete their data?",
        "options": [],
        "example": "Allow export and delete, and disclose retention settings."
      }
    ]
  },
  {
    "key": "nfr",
    "file": "NFR.md",
    "name": "Non-functional requirements",
    "group": 3,
    "desc": "Performance, reliability and usability criteria",
    "core": false,
    "qs": [
      {
        "id": "nfr-1",
        "title": "Quality",
        "prompt": "Which quality attributes matter most?",
        "options": [
          "Performance",
          "Reliability",
          "Accessibility",
          "Maintainability",
          "Several attributes"
        ],
        "example": "Fast local navigation and accessible reading."
      },
      {
        "id": "nfr-2",
        "title": "Targets",
        "prompt": "What measurable targets are realistic?",
        "options": [],
        "example": "Interactive controls respond within 200ms under representative conditions."
      },
      {
        "id": "nfr-3",
        "title": "Evidence",
        "prompt": "How will those targets be verified?",
        "options": [],
        "example": "Measure a fixed test scenario on a mobile viewport."
      }
    ]
  },
  {
    "key": "plan",
    "file": "IMPLEMENTATION-PLAN.md",
    "name": "Implementation plan",
    "group": 3,
    "desc": "Ordered milestones and acceptance gates",
    "core": true,
    "qs": [
      {
        "id": "plan-1",
        "title": "Sequence",
        "prompt": "What should be built first to prove the core value?",
        "options": [],
        "example": "Build project creation and note capture first."
      },
      {
        "id": "plan-2",
        "title": "Milestones",
        "prompt": "What are the next small, testable deliverables?",
        "options": [],
        "example": "Then revision statuses, review flow, search and export."
      },
      {
        "id": "plan-3",
        "title": "Dependencies",
        "prompt": "What must be in place before each step?",
        "options": [],
        "example": "Define the document and state contracts before implementing storage."
      },
      {
        "id": "plan-4",
        "title": "Gate",
        "prompt": "What must pass before release?",
        "options": [],
        "example": "Unit checks and real browser smoke must pass."
      }
    ]
  },
  {
    "key": "tasks",
    "file": "TASKS.md",
    "name": "Build tasks",
    "group": 3,
    "desc": "Actionable work items and dependencies",
    "core": false,
    "qs": [
      {
        "id": "tasks-1",
        "title": "Tasks",
        "prompt": "Which small tasks deliver the first milestone?",
        "options": [],
        "example": "Create project list, add note form, persisted note, revision view."
      },
      {
        "id": "tasks-2",
        "title": "Order",
        "prompt": "Which tasks depend on earlier results?",
        "options": [],
        "example": "Data model before save flow; save flow before review."
      },
      {
        "id": "tasks-3",
        "title": "Done",
        "prompt": "What checks demonstrate each task is complete?",
        "options": [],
        "example": "Each task has an observable acceptance test."
      }
    ]
  },
  {
    "key": "test",
    "file": "TEST-PLAN.md",
    "name": "Test plan",
    "group": 3,
    "desc": "Verification scenarios and release criteria",
    "core": true,
    "qs": [
      {
        "id": "test-1",
        "title": "Paths",
        "prompt": "What user journeys need to be verified?",
        "options": [],
        "example": "Create, edit, approve, reopen, and reload a revision."
      },
      {
        "id": "test-2",
        "title": "Coverage",
        "prompt": "What test layers are appropriate?",
        "options": [
          "Unit and browser",
          "Unit and integration",
          "Manual smoke plus targeted automation",
          "Project-specific"
        ],
        "example": "Unit tests for transitions; browser tests for the user flow."
      },
      {
        "id": "test-3",
        "title": "Failures",
        "prompt": "Which error and recovery cases matter?",
        "options": [],
        "example": "Network failure, missing input, empty workspace, and keyboard access."
      },
      {
        "id": "test-4",
        "title": "Release",
        "prompt": "What must pass and what must be manually verified?",
        "options": [],
        "example": "Report passed and skipped checks; require manual device verification where relevant."
      }
    ]
  },
  {
    "key": "deploy",
    "file": "DEPLOYMENT.md",
    "name": "Deployment & rollback",
    "group": 3,
    "desc": "Environments, releases and rollback strategy",
    "core": false,
    "qs": [
      {
        "id": "deploy-1",
        "title": "Target",
        "prompt": "Where will the application run?",
        "options": [
          "Local-only",
          "Static hosting",
          "Cloud server / serverless",
          "Undecided"
        ],
        "example": "Static hosting for local-first web."
      },
      {
        "id": "deploy-2",
        "title": "Release",
        "prompt": "How should build, checks, approval and deploy be sequenced?",
        "options": [],
        "example": "Build, test, stage, approve, deploy, verify exact release."
      },
      {
        "id": "deploy-3",
        "title": "Rollback",
        "prompt": "How can the last working release be restored?",
        "options": [],
        "example": "Retain previous release and restore if core journeys fail."
      }
    ]
  },
  {
    "key": "ops",
    "file": "RUNBOOK.md",
    "name": "Operations runbook",
    "group": 3,
    "desc": "Operational checks and incident response",
    "core": false,
    "qs": [
      {
        "id": "ops-1",
        "title": "Signals",
        "prompt": "What should be monitored?",
        "options": [],
        "example": "Track availability, failed saves and unexpected client errors."
      },
      {
        "id": "ops-2",
        "title": "Response",
        "prompt": "What should an operator do when the service degrades?",
        "options": [],
        "example": "Inspect the error report; communicate impact; use the verified rollback plan."
      },
      {
        "id": "ops-3",
        "title": "Recovery",
        "prompt": "What verifies recovery?",
        "options": [],
        "example": "Verify the main workflow and confirm error rates normalize."
      }
    ]
  },
  {
    "key": "risk",
    "file": "RISKS.md",
    "name": "Risks & assumptions",
    "group": 3,
    "desc": "Risk, mitigation and unresolved issues",
    "core": false,
    "qs": [
      {
        "id": "risk-1",
        "title": "Risks",
        "prompt": "Which risks could affect expected outcomes?",
        "options": [],
        "example": "Users may lose local data when clearing the browser."
      },
      {
        "id": "risk-2",
        "title": "Assumptions",
        "prompt": "What assumptions need confirmation?",
        "options": [],
        "example": "Assume users can export backups; validate this behavior."
      },
      {
        "id": "risk-3",
        "title": "Mitigation",
        "prompt": "What mitigations or stop conditions apply?",
        "options": [],
        "example": "Offer explicit backup and restore before destructive changes."
      }
    ]
  },
  {
    "key": "env",
    "file": "ENVIRONMENT.md",
    "name": "Environment & configuration",
    "group": 3,
    "desc": "Environments, variable names and setup",
    "core": false,
    "qs": [
      {
        "id": "env-1",
        "title": "Environments",
        "prompt": "Which runtime environments are required?",
        "options": [],
        "example": "Local development, test preview, and production."
      },
      {
        "id": "env-2",
        "title": "Config",
        "prompt": "What configuration names and defaults are needed? Do not enter secret values.",
        "options": [],
        "example": "APP_ENV, PUBLIC_API_URL; never put credentials in this document."
      },
      {
        "id": "env-3",
        "title": "Setup",
        "prompt": "How can someone verify local setup safely?",
        "options": [],
        "example": "Install dependencies, run local server and verify the primary route."
      }
    ]
  },
  {
    "key": "agents",
    "file": "AGENTS.md",
    "name": "Agent instructions",
    "group": 4,
    "desc": "Project context, boundaries and working rules",
    "core": true,
    "qs": [
      {
        "id": "agents-1",
        "title": "Workflow",
        "prompt": "What workflow should coding agents follow?",
        "options": [
          "Spec → Plan → Build → Test → Ship",
          "Test-first",
          "Read-only planning first",
          "Custom workflow"
        ],
        "example": "Spec → Plan → Build → Test → Ship, with approval before release."
      },
      {
        "id": "agents-2",
        "title": "Boundaries",
        "prompt": "Which paths, scope, and release permissions must agents respect?",
        "options": [],
        "example": "Do not change unrelated modules, production data or secrets."
      },
      {
        "id": "agents-3",
        "title": "Commands",
        "prompt": "Which build/test/lint command names are known?",
        "options": [],
        "example": "pnpm test and pnpm build only if confirmed in the repository."
      },
      {
        "id": "agents-4",
        "title": "Quality bar",
        "prompt": "What evidence must agents provide before claiming completion?",
        "options": [],
        "example": "Report actual test results, failures and unverified cases."
      }
    ]
  },
  {
    "key": "readme",
    "file": "README.md",
    "name": "Project README",
    "group": 4,
    "desc": "What it does, setup and usage",
    "core": false,
    "qs": [
      {
        "id": "readme-1",
        "title": "Summary",
        "prompt": "How should the project be described?",
        "options": [],
        "example": "Fieldnotes is a local-first tool for organizing client feedback."
      },
      {
        "id": "readme-2",
        "title": "Setup",
        "prompt": "What prerequisites and startup commands are actually known?",
        "options": [],
        "example": "Install verified dependencies and follow the project setup commands."
      },
      {
        "id": "readme-3",
        "title": "Usage",
        "prompt": "What is the shortest path to using the primary capability?",
        "options": [],
        "example": "Create a project, add feedback, and mark a revision complete."
      }
    ]
  },
  {
    "key": "roadmap",
    "file": "ROADMAP.md",
    "name": "Roadmap",
    "group": 4,
    "desc": "Sequenced future outcomes",
    "core": false,
    "qs": [
      {
        "id": "roadmap-1",
        "title": "Now",
        "prompt": "What outcome belongs in the current release?",
        "options": [],
        "example": "Deliver note capture and approval flow."
      },
      {
        "id": "roadmap-2",
        "title": "Next",
        "prompt": "What is next if the current outcome is validated?",
        "options": [],
        "example": "Explore import/export based on actual feedback."
      },
      {
        "id": "roadmap-3",
        "title": "Later",
        "prompt": "What should remain intentionally uncommitted?",
        "options": [],
        "example": "Cloud collaboration stays uncommitted until users need it."
      }
    ]
  },
  {
    "key": "change",
    "file": "CHANGE-PROPOSAL.md",
    "name": "Change proposal",
    "group": 4,
    "desc": "Intent, impacted behavior and rollout",
    "core": false,
    "qs": [
      {
        "id": "change-1",
        "title": "Why",
        "prompt": "What change is being proposed and why?",
        "options": [],
        "example": "Add an explicit source picker without changing the main reading flow."
      },
      {
        "id": "change-2",
        "title": "Impact",
        "prompt": "What existing behavior is affected?",
        "options": [],
        "example": "Affects card menu and detail view only."
      },
      {
        "id": "change-3",
        "title": "Check",
        "prompt": "How will the changed behavior be verified?",
        "options": [],
        "example": "Verify source selection and that card navigation remains unchanged."
      }
    ]
  },
  {
    "key": "spec",
    "file": "SPEC.md",
    "name": "Feature specification",
    "group": 4,
    "desc": "Requirements and behavior scenarios",
    "core": false,
    "qs": [
      {
        "id": "spec-1",
        "title": "Requirement",
        "prompt": "What must the system do?",
        "options": [],
        "example": "The user can reopen an approved revision without losing its history."
      },
      {
        "id": "spec-2",
        "title": "Scenario",
        "prompt": "Describe a concrete Given/When/Then example.",
        "options": [],
        "example": "Given an approved revision, when reopened, then status is Draft and history remains."
      },
      {
        "id": "spec-3",
        "title": "Non-goals",
        "prompt": "What behavior is deliberately unchanged?",
        "options": [],
        "example": "No automatic changes to unrelated records."
      }
    ]
  },
  {
    "key": "changelog",
    "file": "CHANGELOG.md",
    "name": "Changelog",
    "group": 4,
    "desc": "Verified changes grouped by release",
    "core": false,
    "qs": [
      {
        "id": "changelog-1",
        "title": "Version",
        "prompt": "Which version or change is being documented?",
        "options": [],
        "example": "Version 0.2, after the approved release."
      },
      {
        "id": "changelog-2",
        "title": "Changes",
        "prompt": "What was actually added, changed or fixed?",
        "options": [],
        "example": "Added project export and fixed keyboard focus in dialogs."
      },
      {
        "id": "changelog-3",
        "title": "Evidence",
        "prompt": "Which checks or links confirm the change?",
        "options": [],
        "example": "Record the exact commit and executed checks."
      }
    ]
  },
  {
    "key": "handoff",
    "file": "HANDOFF.md",
    "name": "Agent handoff instructions",
    "group": 4,
    "desc": "Implementation entry point, constraints and evidence",
    "core": false,
    "qs": [
      {
        "id": "handoff-1",
        "title": "Entry point",
        "prompt": "What should the coding agent read first?",
        "options": [],
        "example": "Read AGENTS.md, PRD.md, APP-FLOW.md and the implementation plan first."
      },
      {
        "id": "handoff-2",
        "title": "Scope",
        "prompt": "What is this delivery authorized to implement?",
        "options": [],
        "example": "Build only approved first-release requirements; leave open decisions unresolved."
      },
      {
        "id": "handoff-3",
        "title": "Review gate",
        "prompt": "What must the agent verify before reporting completion?",
        "options": [],
        "example": "Run relevant tests and provide evidence; do not merge or deploy without approval."
      }
    ]
  },
  {
    "key": "context",
    "file": "CONTEXT.md",
    "name": "Project context",
    "group": 4,
    "desc": "Current state, constraints, decisions and next steps",
    "core": false,
    "qs": [
      {
        "id": "context-1",
        "title": "Current state",
        "prompt": "What is verified about the current project?",
        "options": [],
        "example": "The MVP stores project data locally; sync has not been implemented."
      },
      {
        "id": "context-2",
        "title": "Constraints",
        "prompt": "Which rules and decisions remain in force?",
        "options": [],
        "example": "Keep cost free, preserve existing data, and ask before scope changes."
      },
      {
        "id": "context-3",
        "title": "Next",
        "prompt": "What should be done next, and what remains open?",
        "options": [],
        "example": "Finish export tests; cloud sync remains an open decision."
      }
    ]
  },
  {
    "key": "contrib",
    "file": "CONTRIBUTING.md",
    "name": "Contribution guide",
    "group": 4,
    "desc": "Conventions, branches and review",
    "core": false,
    "qs": [
      {
        "id": "contrib-1",
        "title": "Conventions",
        "prompt": "What naming, structure and coding conventions apply?",
        "options": [],
        "example": "Use kebab-case file names and feature-local tests."
      },
      {
        "id": "contrib-2",
        "title": "Workflow",
        "prompt": "How should contributors propose changes?",
        "options": [],
        "example": "Branch from main, keep changes scoped, open a reviewable PR."
      },
      {
        "id": "contrib-3",
        "title": "Review",
        "prompt": "Which checks and approvals are required?",
        "options": [],
        "example": "Run relevant tests and obtain merge approval."
      }
    ]
  },
  {
    "key": "glossary",
    "file": "GLOSSARY.md",
    "name": "Domain glossary",
    "group": 4,
    "desc": "Canonical language and entities",
    "core": false,
    "qs": [
      {
        "id": "glossary-1",
        "title": "Terms",
        "prompt": "Which domain terms need a shared definition?",
        "options": [],
        "example": "Project: container for related revisions; Revision: actionable feedback."
      },
      {
        "id": "glossary-2",
        "title": "Relationships",
        "prompt": "How do these terms relate?",
        "options": [],
        "example": "A project owns multiple revisions; feedback may become one revision."
      },
      {
        "id": "glossary-3",
        "title": "Ambiguity",
        "prompt": "Which words have multiple meanings to avoid?",
        "options": [],
        "example": "Use Revision for the item; reserve Feedback for its source."
      }
    ]
  }
];

export const examples: Readonly<Record<string, readonly string[]>> = Object.fromEntries(catalog.map((template) => [template.key, template.qs.map((question) => question.example)]));

export function findCatalogTemplate(key: string): CatalogTemplate | undefined {
  return catalog.find((template) => template.key === key);
}
