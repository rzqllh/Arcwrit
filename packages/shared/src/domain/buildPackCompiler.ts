import {
  BasicBuildPack,
  basicBuildPackSchema,
  Blueprint,
  BlueprintNode,
  ProBuildPack,
  proBuildPackSchema,
  StackRecommendation,
} from "../schema/buildPack";
import {
  EngineeringStyle,
  OutputLanguage,
  PlanningDepth,
  ProjectSubtype,
} from "../schema/project";
import { validateTraceability } from "../schema/traceabilityValidation";
import {
  AnswerRecord,
  DecisionState,
  PlanningSessionRecord,
} from "../schema/planning";

export interface BuildPackCompileInput {
  project: {
    id: string;
    name: string;
    subtype: ProjectSubtype;
    planningDepth?: PlanningDepth;
    engineeringStyle?: EngineeringStyle;
    outputLanguage?: OutputLanguage;
  };
  blueprint: Blueprint;
  session: PlanningSessionRecord;
  answers?: AnswerRecord[];
  packLevel?: "basic" | "pro";
  customDataModel?: {
    entities?: Array<{ name: string; description: string; fields?: any[] }>;
    relationships?: Array<{
      id: string;
      fromEntity: string;
      toEntity: string;
      type: "one_to_one" | "one_to_many" | "many_to_many";
    }>;
  };
  customInstructions?: {
    principles?: string[];
    scopeBoundaries?: string[];
    verificationCommands?: string[];
  };
  customStack?: StackRecommendation[];
}

function getDefaultStackForSubtype(
  subtype: ProjectSubtype,
  style: EngineeringStyle = "balanced",
): StackRecommendation[] {
  const stacks: Record<ProjectSubtype, StackRecommendation[]> = {
    saas_web: [
      {
        id: "stack-frontend",
        technology: "React + TypeScript + Vite",
        purpose: "Frontend UI and interactive application state",
        rationale: "Fast build times and simple static deployment",
      },
      {
        id: "stack-api",
        technology: "Hono on Cloudflare Workers",
        purpose: "Edge API and business logic",
        rationale: "Ultra-low latency with web-standards request handling",
      },
      {
        id: "stack-db",
        technology: "Supabase Postgres + Auth + RLS",
        purpose: "Relational persistence and row-level authorization",
        rationale: "Secure user isolation and robust PostgreSQL ecosystem",
      },
    ],
    dashboard_internal: [
      {
        id: "stack-frontend",
        technology: "React + TanStack Table + Tailwind CSS",
        purpose: "Data tables, dashboards, and internal controls",
        rationale: "High performance for complex data grids",
      },
      {
        id: "stack-db",
        technology: "Postgres with Row Level Security",
        purpose: "Role-based access and data storage",
        rationale: "Strict RBAC boundaries",
      },
    ],
    ecommerce_pos: [
      {
        id: "stack-frontend",
        technology: "React + Tailwind CSS + IndexedDB Offline Sync",
        purpose: "Point-of-sale checkout and order processing",
        rationale: "Guarantees offline operation during network disruption",
      },
      {
        id: "stack-db",
        technology: "Postgres + Supabase Realtime",
        purpose: "Order synchronization and inventory ledger",
        rationale: "ACID transactions with instant status updates",
      },
    ],
    landing_company: [
      {
        id: "stack-frontend",
        technology: "Astro / Next.js Static Export + Tailwind CSS",
        purpose: "High-speed marketing page and SEO presentation",
        rationale: "Zero JavaScript overhead for optimal PageSpeed",
      },
    ],
    community_content: [
      {
        id: "stack-frontend",
        technology: "Next.js / React + Tailwind CSS",
        purpose: "Community feeds, discussions, and member profiles",
        rationale: "SSR for public indexing and responsive client routing",
      },
      {
        id: "stack-db",
        technology: "PostgreSQL + Full Text Search",
        purpose: "Content persistence and query index",
        rationale: "Integrated search without additional infrastructure",
      },
    ],
    custom: [
      {
        id: "stack-core",
        technology: "TypeScript + Modern Modular Framework",
        purpose: "Core domain application logic",
        rationale: "Strict typing and clean architecture",
      },
    ],
  };

  const selected = stacks[subtype] || stacks.custom;
  if (style === "rigorous") {
    return [
      ...selected,
      {
        id: "stack-testing",
        technology: "Vitest + Playwright",
        purpose: "Automated unit, integration, and E2E regression verification",
        rationale: "Ensures comprehensive test-driven quality assurance",
      },
    ];
  }
  return selected;
}

export function compileBuildPack(
  input: BuildPackCompileInput,
): BasicBuildPack | ProBuildPack {
  const {
    project,
    blueprint,
    session,
    answers = [],
    packLevel = "basic",
    customDataModel,
    customInstructions,
    customStack,
  } = input;

  const now = new Date().toISOString();
  const normalizedCtx = (session.normalizedContext ?? {}) as Record<string, any>;

  // 1. Brief
  const problem =
    normalizedCtx.primaryProblem ||
    `Menyediakan solusi terstruktur untuk ${project.name}`;
  const targetUser = normalizedCtx.targetUser || "Pengguna dan operator sistem";
  const proposedSolution =
    normalizedCtx.summary || `Aplikasi terintegrasi untuk ${project.name}`;
  const firstSuccessAction =
    normalizedCtx.firstSuccessAction || "Menyelesaikan alur utama aplikasi pertama kali";

  // 2. Scope
  const inScopeNodes = blueprint.nodes.filter(
    (n) => n.priority === "must" || n.priority === "should" || n.priority === "could",
  );
  const outOfScopeNodes = blueprint.nodes.filter((n) => n.priority === "wont_now");

  const inScope = [
    ...inScopeNodes.map((n) => `${n.title}: ${n.description || "Fitur terintegrasi"}`),
  ];
  const outOfScope = [
    ...outOfScopeNodes.map((n) => `${n.title} (Ditunda untuk versi berikutnya)`),
    "Pengembangan di luar batasan MVP yang disepakati",
  ];

  // 3. Stack Recommendations
  const recommendedStack =
    customStack && customStack.length > 0
      ? customStack
      : getDefaultStackForSubtype(
          project.subtype,
          project.engineeringStyle || "balanced",
        );

  // 4. Delivery Phases
  const defaultPhases = [
    {
      id: "phase-mvp",
      name: "Fase 1: MVP Core",
      description: "Fondasi arsitektur dan fungsionalitas inti produk",
    },
    {
      id: "phase-v1",
      name: "Fase 2: Enhancement & Polish",
      description: "Fitur pendukung, otomasi, dan penyempurnaan alur kerja",
    },
  ];

  // 5. Blueprint Nodes Sanitization & Alignment
  const sanitizedNodes: BlueprintNode[] = blueprint.nodes.map((node) => ({
    ...node,
    deliveryPhase:
      node.deliveryPhase === "MVP" || !node.deliveryPhase
        ? "phase-mvp"
        : node.deliveryPhase.startsWith("phase-")
        ? node.deliveryPhase
        : "phase-v1",
    visibility: packLevel === "basic" ? "basic" : node.visibility || "basic",
  }));

  const sanitizedBlueprint = {
    nodes: sanitizedNodes,
    dependencies: blueprint.dependencies || [],
  };

  // 6. Delivery Tasks Generation
  let featureNodes = sanitizedNodes.filter(
    (n) => n.type === "feature" || n.type === "subfeature",
  );

  // If no feature or subfeature nodes exist yet, synthesize a feature node under root
  if (featureNodes.length === 0 && sanitizedNodes.length > 0) {
    const rootNode = sanitizedNodes[0];
    const defaultFeature: BlueprintNode = {
      id: crypto.randomUUID(),
      title: `Fondasi & Alur Utama: ${rootNode.title}`,
      description: `Inisialisasi modul utama dan fungsionalitas inti produk ${rootNode.title}`,
      type: "feature",
      decisionState: "confirmed",
      priority: "must",
      deliveryPhase: "phase-mvp",
      parentId: rootNode.id,
      dependencyIds: [],
      sourceAnswerIds: [],
      visibility: "basic",
      createdAt: now,
      updatedAt: now,
    };
    sanitizedNodes.push(defaultFeature);
    featureNodes = [defaultFeature];
  }

  const tasks = featureNodes.map((node) => {
    const taskId = `task-${node.id.slice(0, 8)}`;
    return {
      id: taskId,
      title: `Implementasi: ${node.title}`,
      description:
        node.description ||
        `Bangun modul ${node.title} beserta integrasi alur kerja terkait.`,
      phaseId: node.deliveryPhase || "phase-mvp",
      sourceRequirementRefs: [node.id],
      acceptanceCriteria: [
        {
          id: `ac-${node.id.slice(0, 8)}-1`,
          statement: `Komponen ${node.title} dapat diakses dan berfungsi sesuai spesifikasi.`,
        },
        {
          id: `ac-${node.id.slice(0, 8)}-2`,
          statement: `Validasi input dan penanganan error berjalan dengan benar pada ${node.title}.`,
        },
      ],
    };
  });

  // 7. Data Model
  const defaultEntities =
    customDataModel?.entities && customDataModel.entities.length > 0
      ? customDataModel.entities
      : [
          {
            name: "User",
            description: "Pengguna terautentikasi dan hak akses sistem",
            ...(packLevel === "pro"
              ? {
                  fields: [
                    { name: "id", type: "uuid", required: true, primaryKey: true },
                    { name: "email", type: "text", required: true },
                    { name: "role", type: "text", required: true },
                  ],
                }
              : {}),
          },
          {
            name: `${project.name.replace(/[^a-zA-Z0-9]/g, "") || "Item"}Record`,
            description: "Entitas data utama untuk transaksi dan entri sistem",
            ...(packLevel === "pro"
              ? {
                  fields: [
                    { name: "id", type: "uuid", required: true, primaryKey: true },
                    { name: "ownerId", type: "uuid", required: true, foreignKey: "User.id" },
                    { name: "status", type: "text", required: true },
                  ],
                }
              : {}),
          },
        ];

  const defaultRelationships =
    customDataModel?.relationships && customDataModel.relationships.length > 0
      ? customDataModel.relationships
      : [
          {
            id: "rel-user-record",
            fromEntity: "User",
            toEntity: `${project.name.replace(/[^a-zA-Z0-9]/g, "") || "Item"}Record`,
            type: "one_to_many" as const,
          },
        ];

  // 8. Project Instructions
  const projectInstructions = {
    principles: customInstructions?.principles || [
      "Jadikan data terstruktur kanonikal sebagai sumber kebenaran tunggal",
      "Pertahankan konvensi arsitektur dan aturan pengujian yang sudah ada",
      "Jangan mengasumsikan fitur yang belum dikonfirmasi oleh pengguna",
    ],
    scopeBoundaries: customInstructions?.scopeBoundaries || [
      "Fokus pada implementasi fitur dalam cakupan MVP",
      "Hindari penambahan dependensi baru tanpa persetujuan eksplisit",
    ],
    verificationCommands: customInstructions?.verificationCommands || [
      "pnpm test",
      "pnpm typecheck",
      "pnpm lint",
      "pnpm build",
    ],
  };

  // 9. Decision Register & Unresolved Items
  const decisionRegister: any[] = [];
  const unresolvedItems: any[] = [];

  // Register decisions from answers history
  for (const ans of answers) {
    const decisionState: DecisionState = ans.decisionState || "confirmed";
    if (decisionState === "confirmed") {
      decisionRegister.push({
        id: `decision-${ans.questionId}`,
        topic: ans.questionSnapshot?.topic || "general",
        state: "confirmed",
        selectedValue: ans.answer,
        relatedSelections: [
          {
            sourceRef: `answer-${ans.id}`,
            value: ans.answer,
          },
        ],
      });
    } else if (decisionState === "assumed") {
      decisionRegister.push({
        id: `decision-${ans.questionId}`,
        topic: ans.questionSnapshot?.topic || "general",
        state: "assumed",
        selectedValue: ans.answer,
        relatedSelections: [
          {
            sourceRef: `answer-${ans.id}`,
            value: ans.answer,
          },
        ],
      });
    } else {
      decisionRegister.push({
        id: `decision-${ans.questionId}`,
        topic: ans.questionSnapshot?.topic || "general",
        state: "unresolved",
        relatedSelections: [],
      });
      unresolvedItems.push({
        id: `unres-${ans.questionId}`,
        topic: ans.questionSnapshot?.topic || "general",
        reason: "Keputusan dilewati saat sesi perencanaan.",
        sourceRefs: [`question-${ans.questionId}`],
      });
    }
  }

  // Register decisions from unresolved decisions in session
  if (session.unresolvedDecisions && session.unresolvedDecisions.length > 0) {
    for (const unres of session.unresolvedDecisions) {
      if (!unresolvedItems.some((u) => u.id === `unres-${unres.id}`)) {
        unresolvedItems.push({
          id: `unres-${unres.id}`,
          topic: unres.topic,
          reason: unres.reason || "Keputusan belum ditentukan.",
          sourceRefs: [unres.id],
        });
      }
    }
  }

  // Fallback decision register entry if empty
  if (decisionRegister.length === 0) {
    decisionRegister.push({
      id: "decision-scope-baseline",
      topic: "scope_boundary",
      state: "confirmed",
      selectedValue: "MVP Baseline Approved",
      relatedSelections: [
        {
          sourceRef: "session-init",
          value: "MVP Baseline Approved",
        },
      ],
    });
  }

  // Assemble Basic Build Pack
  const basicPackData: BasicBuildPack = {
    meta: {
      schemaVersion: "1.0",
      packLevel: "basic",
      createdAt: now,
      updatedAt: now,
    },
    brief: {
      problem,
      targetUser,
      proposedSolution,
      firstSuccessAction,
    },
    scope: {
      inScope,
      outOfScope,
    },
    recommendedStack,
    blueprint: sanitizedBlueprint as any,
    dataModel: {
      entities: defaultEntities.map((e) => ({
        name: e.name,
        description: e.description,
      })),
      relationships: defaultRelationships,
    },
    delivery: {
      phases: defaultPhases,
      tasks,
    },
    projectInstructions,
    decisionRegister,
    unresolved: unresolvedItems,
  };

  if (packLevel === "basic") {
    const parseResult = basicBuildPackSchema.safeParse(basicPackData);
    if (!parseResult.success) {
      throw new Error(
        `Gagal kompilasi Basic Build Pack: ${parseResult.error.message}`,
      );
    }
    const traceResult = validateTraceability(parseResult.data);
    if (!traceResult.valid) {
      throw new Error(
        `Traceability error pada Basic Build Pack: ${traceResult.errors.join(", ")}`,
      );
    }
    return parseResult.data;
  }

  // Assemble Pro Build Pack if requested
  const proPackData: ProBuildPack = {
    ...basicPackData,
    meta: {
      ...basicPackData.meta,
      packLevel: "pro",
    },
    brief: {
      ...basicPackData.brief,
      deepPrd: `PRD Mendalam untuk ${project.name}: Menjelaskan arsitektur terinci, batasan non-fungsional, dan matriks hak akses.`,
    },
    users: [targetUser, "System Administrator"],
    glossary: [
      {
        term: project.name,
        definition: `Aplikasi target yang dibangun dalam Build Pack ini.`,
      },
    ],
    journeys: [
      {
        id: "journey-primary-flow",
        name: "Alur Kerja Utama",
        steps: [
          {
            id: "step-1",
            actor: targetUser,
            action: firstSuccessAction,
            outcome: "Hasil tercapai sesuai ekspektasi",
          },
        ],
        sourceRequirementRefs: tasks[0]?.sourceRequirementRefs || [],
      },
    ],
    screens: [
      {
        id: "screen-main-dashboard",
        name: "Dashboard Utama",
        entitiesUsed: [defaultEntities[0].name],
        behaviors: [
          {
            id: "beh-load-dashboard",
            trigger: "Pengguna membuka aplikasi",
            outcome: "Menampilkan data ringkasan",
            sourceRequirementRefs: tasks[0]?.sourceRequirementRefs || [],
          },
        ],
      },
    ],
    dataModel: {
      entities: defaultEntities as any,
      relationships: defaultRelationships,
    },
    apiContracts: [
      {
        endpoint: "/api/v1/records",
        method: "GET",
        description: "Mengambil daftar record aktif",
        permissions: ["record:read"],
      },
    ],
    permissions: [
      {
        roleId: "role-admin",
        roleName: "Administrator",
        permissionIds: ["record:read", "record:write"],
      },
    ],
    businessRules: [],
    edgeCases: [],
    nonFunctionalRequirements: [],
    securityRequirements: [],
    privacyRequirements: [],
    architectureDecisions: [
      {
        id: "adr-001",
        title: "Pemisahan Domain & State Kanonikal",
        status: "accepted",
        context: "Kebutuhan determinisme dan modularitas",
        decision: "Menggunakan Zod schemas dan compiler terisolasi",
        consequences: ["Konsistensi data terjamin", "Bebas dari mutasi tidak terkontrol"],
        sourceRequirementRefs: tasks[0]?.sourceRequirementRefs || [],
      },
    ],
    delivery: {
      phases: defaultPhases,
      tasks,
      taskDependencies: [],
      readinessChecks: [],
    },
    testing: {
      strategy: "Unit test domain logic dan E2E test alur kritis",
      criticalScenarios: [
        {
          id: "test-crit-1",
          title: "Verifikasi alur transaksi utama tanpa kegagalan",
          sourceRequirementRefs: tasks[0]?.sourceRequirementRefs || [],
        },
      ],
    },
    deployment: {
      environments: [
        { id: "env-prod", name: "Production" },
        { id: "env-staging", name: "Staging" },
      ],
      notes: ["Automated CI/CD via GitHub Actions"],
    },
    observability: {
      signals: [
        {
          id: "sig-http-latency",
          name: "HTTP Request Latency",
          type: "metric",
          description: "Mengukur performa endpoint API",
        },
      ],
    },
  };

  const proParseResult = proBuildPackSchema.safeParse(proPackData);
  if (!proParseResult.success) {
    throw new Error(
      `Gagal kompilasi Pro Build Pack: ${proParseResult.error.message}`,
    );
  }
  const proTraceResult = validateTraceability(proParseResult.data);
  if (!proTraceResult.valid) {
    throw new Error(
      `Traceability error pada Pro Build Pack: ${proTraceResult.errors.join(", ")}`,
    );
  }
  return proParseResult.data;
}
