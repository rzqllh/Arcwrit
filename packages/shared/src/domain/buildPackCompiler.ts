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
  _style: EngineeringStyle = "balanced",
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
      {
        id: "stack-state",
        technology: "TanStack Query + Zustand",
        purpose: "Client state management and optimistic server sync",
        rationale: "Predictable caching and minimal boilerplate for UI reactivity",
      },
      {
        id: "stack-testing",
        technology: "Vitest + Playwright",
        purpose: "Automated unit, integration, and E2E regression verification",
        rationale: "Ensures comprehensive test-driven quality assurance",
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
        id: "stack-api",
        technology: "Hono / Node.js REST Gateway",
        purpose: "Internal API orchestration and business validations",
        rationale: "Clean endpoints with strict contract enforcement",
      },
      {
        id: "stack-db",
        technology: "Postgres with Row Level Security",
        purpose: "Role-based access and data storage",
        rationale: "Strict RBAC boundaries",
      },
      {
        id: "stack-auth",
        technology: "Supabase Auth + Role-Based Access Control",
        purpose: "User authentication, role assignment, and audit logs",
        rationale: "Defensible security perimeter for administrative tools",
      },
      {
        id: "stack-testing",
        technology: "Vitest + Playwright",
        purpose: "Automated regression verification",
        rationale: "Guarantees mission-critical data flows remain stable",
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
      {
        id: "stack-payment",
        technology: "Midtrans Payment Gateway / QRIS",
        purpose: "Secure checkout transactions and payment verification",
        rationale: "Reliable automated webhook and settlement reconciliation",
      },
      {
        id: "stack-hardware",
        technology: "WebUSB / ESC-POS Thermal Printer Adapter",
        purpose: "Receipt printing and local barcode scanner integration",
        rationale: "Direct hardware communication without native desktop bridges",
      },
      {
        id: "stack-testing",
        technology: "Vitest + Playwright",
        purpose: "Financial transaction and offline sync test suite",
        rationale: "Protects payment flows and transactional integrity",
      },
    ],
    landing_company: [
      {
        id: "stack-frontend",
        technology: "Astro / Next.js Static Export + Tailwind CSS",
        purpose: "High-speed marketing page and SEO presentation",
        rationale: "Zero JavaScript overhead for optimal PageSpeed",
      },
      {
        id: "stack-forms",
        technology: "Serverless Form Handlers + Email Webhook",
        purpose: "Lead capture and instant notification forwarding",
        rationale: "Reliable inbound contact processing with zero server maintenance",
      },
      {
        id: "stack-seo",
        technology: "OpenGraph Meta Engine + Structured JSON-LD",
        purpose: "Search engine visibility and rich social previews",
        rationale: "Maximizes discovery and consistent branding on sharing",
      },
      {
        id: "stack-analytics",
        technology: "Privacy-First Lightweight Web Analytics",
        purpose: "Conversion tracking and traffic insights",
        rationale: "GDPR-compliant telemetry without third-party tracking bloat",
      },
      {
        id: "stack-testing",
        technology: "Lighthouse CI + Playwright",
        purpose: "Automated performance, accessibility, and visual checks",
        rationale: "Preserves top-tier performance scores across releases",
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
      {
        id: "stack-storage",
        technology: "S3-Compatible Object Storage + CDN",
        purpose: "Media asset hosting, image optimization, and CDN delivery",
        rationale: "Scalable asset delivery with minimal latency",
      },
      {
        id: "stack-realtime",
        technology: "WebSockets / SSE Feed Synchronization",
        purpose: "Live interaction updates, comment streams, and alerts",
        rationale: "Instant engagement feedback without polling overhead",
      },
      {
        id: "stack-testing",
        technology: "Vitest + Playwright",
        purpose: "Feed pagination and interaction test automation",
        rationale: "Ensures interactive features function correctly at scale",
      },
    ],
    custom: [
      {
        id: "stack-frontend",
        technology: "React + TypeScript + Tailwind CSS",
        purpose: "Frontend UI, interaksi pengguna responsif, dan visualisasi status",
        rationale: "Ekosistem komponen yang matang dengan waktu build cepat",
      },
      {
        id: "stack-core",
        technology: "TypeScript Modular Domain Engine",
        purpose: "Logika domain inti, validasi data deterministik, dan alur komputasi",
        rationale: "Strict typing dan clean separation of concerns tanpa dependensi eksternal berlebih",
      },
      {
        id: "stack-storage",
        technology: "IndexedDB / Local Storage + Supabase Postgres",
        purpose: "Persistensi data lokal dan sinkronisasi opsional ke cloud",
        rationale: "Menjamin ketersediaan instan di sisi klien dengan opsi persistensi terpusat",
      },
      {
        id: "stack-integration",
        technology: "Client-side Web APIs & External Adapters",
        purpose: "Integrasi modul spesifik (OCR / Algoritma Rekomendasi / Export Engine)",
        rationale: "Dapat dieksekusi langsung di browser tanpa ketergantungan API berbayar",
      },
      {
        id: "stack-testing",
        technology: "Vitest + Playwright",
        purpose: "Pengujian otomatis unit, integrasi komponen, dan verifikasi alur kerja utama",
        rationale: "Menjaga kualitas rilis dan memastikan keandalan fungsional",
      },
    ],
  };

  return stacks[subtype] || stacks.custom;
}

export function resolveAnswerValue(answer: unknown, snapshot?: any): string {
  if (typeof answer === "string") {
    if (answer.startsWith("{") && answer.includes("selectedOptionIds")) {
      try {
        const parsed = JSON.parse(answer);
        return resolveAnswerValue(parsed, snapshot);
      } catch {
        return answer;
      }
    }
    return answer;
  }

  if (answer && typeof answer === "object") {
    const obj = answer as { selectedOptionIds?: string[]; customText?: string | null };
    const parts: string[] = [];

    if (obj.selectedOptionIds && Array.isArray(obj.selectedOptionIds) && obj.selectedOptionIds.length > 0) {
      if (snapshot?.options && Array.isArray(snapshot.options)) {
        const matchedLabels = obj.selectedOptionIds
          .map((id) => snapshot.options.find((opt: any) => opt.id === id)?.label || id)
          .filter(Boolean);
        if (matchedLabels.length > 0) {
          parts.push(matchedLabels.join(", "));
        }
      } else {
        parts.push(obj.selectedOptionIds.join(", "));
      }
    }

    if (obj.customText && typeof obj.customText === "string" && obj.customText.trim()) {
      parts.push(`Kustom: ${obj.customText.trim()}`);
    }

    if (parts.length > 0) {
      return parts.join(" | ");
    }
  }

  return answer !== undefined && answer !== null ? String(answer) : "Keputusan tersimpan";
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
  const cleanProjectName =
    project.name.replace(/[^a-zA-Z0-9]/g, "") || "App";

  const defaultEntities =
    customDataModel?.entities && customDataModel.entities.length > 0
      ? customDataModel.entities
      : [
          {
            name: "UserProfile",
            description: "Profil pengguna, hak akses sistem, dan preferensi lokal",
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
            name: `${cleanProjectName}CoreItem`,
            description: `Entitas data utama untuk pengelolaan entri ${project.name}`,
            ...(packLevel === "pro"
              ? {
                  fields: [
                    { name: "id", type: "uuid", required: true, primaryKey: true },
                    { name: "ownerId", type: "uuid", required: true, foreignKey: "UserProfile.id" },
                    { name: "status", type: "text", required: true },
                  ],
                }
              : {}),
          },
          {
            name: `${cleanProjectName}Config`,
            description: "Parameter konfigurasi spesifik, aturan validasi, dan alur kerja",
            ...(packLevel === "pro"
              ? {
                  fields: [
                    { name: "id", type: "uuid", required: true, primaryKey: true },
                    { name: "coreItemId", type: "uuid", required: true, foreignKey: `${cleanProjectName}CoreItem.id` },
                    { name: "key", type: "text", required: true },
                  ],
                }
              : {}),
          },
          {
            name: `${cleanProjectName}ActivityLog`,
            description: "Riwayat aktivitas, pemrosesan scanner/input, dan audit perubahan",
            ...(packLevel === "pro"
              ? {
                  fields: [
                    { name: "id", type: "uuid", required: true, primaryKey: true },
                    { name: "coreItemId", type: "uuid", required: true, foreignKey: `${cleanProjectName}CoreItem.id` },
                    { name: "action", type: "text", required: true },
                  ],
                }
              : {}),
          },
          {
            name: `${cleanProjectName}Recommendation`,
            description: "Hasil komputasi, rekomendasi optimal, dan ringkasan kalkulasi",
            ...(packLevel === "pro"
              ? {
                  fields: [
                    { name: "id", type: "uuid", required: true, primaryKey: true },
                    { name: "coreItemId", type: "uuid", required: true, foreignKey: `${cleanProjectName}CoreItem.id` },
                    { name: "score", type: "numeric", required: true },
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
            id: "rel-user-core",
            fromEntity: "UserProfile",
            toEntity: `${cleanProjectName}CoreItem`,
            type: "one_to_many" as const,
          },
          {
            id: "rel-core-config",
            fromEntity: `${cleanProjectName}CoreItem`,
            toEntity: `${cleanProjectName}Config`,
            type: "one_to_many" as const,
          },
          {
            id: "rel-core-log",
            fromEntity: `${cleanProjectName}CoreItem`,
            toEntity: `${cleanProjectName}ActivityLog`,
            type: "one_to_many" as const,
          },
          {
            id: "rel-core-recommendation",
            fromEntity: `${cleanProjectName}CoreItem`,
            toEntity: `${cleanProjectName}Recommendation`,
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
    const resolvedVal = resolveAnswerValue(ans.answer, ans.questionSnapshot);
    if (decisionState === "confirmed") {
      decisionRegister.push({
        id: `decision-${ans.questionId}`,
        topic: ans.questionSnapshot?.topic || "general",
        state: "confirmed",
        selectedValue: resolvedVal,
        relatedSelections: [
          {
            sourceRef: `answer-${ans.id}`,
            value: resolvedVal,
          },
        ],
      });
    } else if (decisionState === "assumed") {
      decisionRegister.push({
        id: `decision-${ans.questionId}`,
        topic: ans.questionSnapshot?.topic || "general",
        state: "assumed",
        selectedValue: resolvedVal,
        relatedSelections: [
          {
            sourceRef: `answer-${ans.id}`,
            value: resolvedVal,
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

  // Ensure standard architectural baseline decisions exist to cover the 5 key axes
  const baselineDecisions = [
    {
      topic: "scope_boundary",
      selectedValue: "Fokus MVP: Batasan fitur terdefinisi & disepakati",
      state: "confirmed" as const,
    },
    {
      topic: "runtime_architecture",
      selectedValue: "Client-side First dengan Modular Domain Engine",
      state: "confirmed" as const,
    },
    {
      topic: "data_persistence",
      selectedValue: "Penyimpanan Lokal Deterministik (Local-First Sync)",
      state: "assumed" as const,
    },
    {
      topic: "integration_boundary",
      selectedValue: "Modul Independen tanpa Vendor Lock-In Eksternal",
      state: "assumed" as const,
    },
    {
      topic: "quality_standards",
      selectedValue: "Strict Typecheck, Schema Validation & Unit Test Suite",
      state: "confirmed" as const,
    },
  ];

  for (const base of baselineDecisions) {
    if (!decisionRegister.some((d) => d.topic === base.topic)) {
      decisionRegister.push({
        id: `decision-${base.topic}`,
        topic: base.topic,
        state: base.state,
        selectedValue: base.selectedValue,
        relatedSelections: [
          {
            sourceRef: "architecture-baseline",
            value: base.selectedValue,
          },
        ],
      });
    }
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
