// Curated from the featured list on github.com/Priyadharsan-85.
// Live stars / language / last-push values are merged in from the GitHub API
// at build time (see src/lib/github.ts); the values here are the fallback.

export type FeaturedProject = {
  repo: string;
  title: string;
  blurb: string;
  tags: string[];
  language: string;
  liveUrl?: string;
  hue: string; // accent used for the card glow
};

export const featuredProjects: FeaturedProject[] = [
  {
    repo: "shadow-upgrade",
    title: "shadow-upgrade",
    blurb:
      "Records how your app really calls a dependency, replays those calls on the new version and flags silent breaking changes before you merge.",
    tags: ["TypeScript", "Node.js", "CLI", "GitHub Action"],
    language: "TypeScript",
    liveUrl: "https://www.npmjs.com/package/shadow-upgrade",
    hue: "#ffb547",
  },
  {
    repo: "SyncForge",
    title: "SyncForge",
    blurb:
      "Real-time collaborative code workspace: offline-first CRDT editing, branches, pull requests and AI drafts you approve.",
    tags: ["React", "Yjs", "Socket.IO", "Redis", "Docker"],
    language: "JavaScript",
    liveUrl: "https://syncforge-oj5v.onrender.com/",
    hue: "#7aa2ff",
  },
  {
    repo: "Lantern",
    title: "Lantern",
    blurb:
      "Distributed tracing from scratch: a Node.js SDK, a collector and a React dashboard with a span waterfall, on Cloudflare Workers + D1.",
    tags: ["Node.js", "React", "ClickHouse", "Cloudflare"],
    language: "JavaScript",
    liveUrl: "https://lantern-tracing.lantern-observability.workers.dev/demo",
    hue: "#ff7a59",
  },
  {
    repo: "VaultStream",
    title: "VaultStream",
    blurb:
      "Ledger & payments API with double-entry journals, JWT auth, idempotency keys and reconciliation, plus a React ops dashboard.",
    tags: ["Java 17", "Spring Boot", "PostgreSQL", "Docker"],
    language: "Java",
    hue: "#5ef2c6",
  },
  {
    repo: "redblue-room",
    title: "Red/Blue Room",
    blurb:
      "Three AI agents attack, defend and referee a vulnerable app until every fix holds. Agent-to-Agent Hackathon, Security track.",
    tags: ["Python", "AI Agents", "Security"],
    language: "Python",
    hue: "#ff5d73",
  },
  {
    repo: "KanakkuPillai",
    title: "KanakkuPillai",
    blurb:
      "Voice-first credit book for Tamil Nadu's neighbourhood shop owners. Speak the entry in Tamil. No typing.",
    tags: ["TypeScript", "Vite", "Web Speech API"],
    language: "TypeScript",
    hue: "#ffd166",
  },
  {
    repo: "NexaGuard",
    title: "NexaGuard",
    blurb:
      "AI-powered finance guardian with budget tracking, Isolation Forest fraud detection and Account Aggregator integration.",
    tags: ["React", "Express", "PostgreSQL", "Flask"],
    language: "JavaScript",
    hue: "#9b8cff",
  },
  {
    repo: "Kairos",
    title: "Kairos",
    blurb:
      "RPG-themed habit tracker that turns routines into quests. Published on APKPure, Aptoide and Huawei AppGallery.",
    tags: ["React Native", "Expo", "Supabase"],
    language: "TypeScript",
    hue: "#4fd1ff",
  },
  {
    repo: "open-tweak",
    title: "OpenTweak",
    blurb:
      "Browser extension that auto-fixes WCAG violations client-side and runs on-device AI alt text via Transformers.js.",
    tags: ["Manifest V3", "Transformers.js", "WASM"],
    language: "TypeScript",
    hue: "#c3f73a",
  },
  {
    repo: "PharmaChain",
    title: "PharmaChain",
    blurb:
      "Counterfeit medicine detection and supply-chain tracking using ESP32 + RFID hardware and a live Next.js dashboard.",
    tags: ["ESP32", "RFID", "Firebase", "Next.js"],
    language: "TypeScript",
    hue: "#ff9f6b",
  },
];
