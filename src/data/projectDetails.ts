// Detail pages for each featured project. Architecture is taken from each
// repo's README; screenshots come from the repos' docs or were captured by
// running the app locally with its bundled demo/sample data.

export type NodeKind = "client" | "service" | "data" | "external" | "agent" | "device";

export type DiagramNode = {
  id: string;
  label: string;
  sub?: string;
  col: number;
  row: number;
  kind: NodeKind;
};

export type DiagramEdge = { from: string; to: string; label?: string; dashed?: boolean };

export type Shot = { src: string; caption: string; device: "desktop" | "mobile" | "terminal" };

export type ProjectDetail = {
  tagline: string;
  problem: string;
  highlights: { title: string; body: string }[];
  diagram: { title: string; nodes: DiagramNode[]; edges: DiagramEdge[] };
  shots: Shot[];
};

export const projectDetails: Record<string, ProjectDetail> = {
  "shadow-upgrade": {
    tagline: "Catch silent breaking changes in dependency upgrades before you merge.",
    problem:
      "Tests pass, Dependabot says the upgrade is fine, you merge it — and a week later customers read 12/05/2026 as 12 May instead of 5 December. Nothing crashed; a library simply started behaving differently behind the same function name.",
    highlights: [
      { title: "Record real calls", body: "A preload hook wraps tracked packages in transparent proxies and records arguments, results and the file:line that made each call — secrets redacted." },
      { title: "Replay in sandboxes", body: "Old and new versions install into isolated sandboxes with install scripts disabled, replaying calls in separate Node processes." },
      { title: "No false alarms", body: "The old version is replayed twice; calls that disagree with themselves are marked unstable and never reported." },
      { title: "Ships as a GitHub Action", body: "Comments on Dependabot and Renovate PRs with changes grouped by severity, next to the matching changelog lines." },
    ],
    diagram: {
      title: "Record → replay → compare → report",
      nodes: [
        { id: "tests", label: "Your tests", sub: "npm test / dev server", col: 0, row: 1, kind: "client" },
        { id: "hook", label: "Record hook", sub: "proxies · file:line · redaction", col: 1, row: 1, kind: "service" },
        { id: "rec", label: "Recording", sub: "calls + results", col: 2, row: 1, kind: "data" },
        { id: "old", label: "Old version ×2", sub: "isolated sandbox", col: 3, row: 0, kind: "service" },
        { id: "new", label: "New version", sub: "isolated sandbox", col: 3, row: 2, kind: "service" },
        { id: "cmp", label: "Compare", sub: "drop unstable · structural diff", col: 4, row: 1, kind: "service" },
        { id: "out", label: "Report", sub: "CLI · PR comment · JSON", col: 5, row: 1, kind: "external" },
      ],
      edges: [
        { from: "tests", to: "hook", label: "require()" },
        { from: "hook", to: "rec" },
        { from: "rec", to: "old", label: "replay" },
        { from: "rec", to: "new", label: "replay" },
        { from: "old", to: "cmp" },
        { from: "new", to: "cmp" },
        { from: "cmp", to: "out", label: "by severity" },
      ],
    },
    shots: [{ src: "/projects/shadow-upgrade/check-output.svg", caption: "shadow-upgrade check flags a date-format change and quotes the changelog", device: "terminal" }],
  },

  SyncForge: {
    tagline: "A real-time collaborative code workspace with branches, PRs and AI drafts.",
    problem:
      "Pair-programming tools either lock files or lose edits when the network drops. SyncForge lets a whole team edit the same files at once, offline-first, with Git-style branches and pull requests on top.",
    highlights: [
      { title: "Conflict-free editing", body: "Every keystroke travels as a Yjs CRDT update, so concurrent edits merge without locks." },
      { title: "Offline-first", body: "Edits persist in IndexedDB and reconcile automatically when the connection returns." },
      { title: "Branches & pull requests", body: "Snapshot the live workspace into commits, branch, diff and three-way merge — conflicts are reported, never overwritten." },
      { title: "Scales horizontally", body: "Updates are persisted to Redis before broadcast and fanned out to other instances over pub/sub." },
    ],
    diagram: {
      title: "One keystroke, end to end",
      nodes: [
        { id: "a", label: "Browser A", sub: "Monaco · Yjs replica", col: 0, row: 0, kind: "client" },
        { id: "idb", label: "IndexedDB", sub: "offline cache", col: 0, row: 2, kind: "data" },
        { id: "s1", label: "Server instance", sub: "Express · Socket.IO · Yjs", col: 1, row: 0, kind: "service" },
        { id: "redis", label: "Redis 7", sub: "streams · metadata · pub/sub", col: 2, row: 1, kind: "data" },
        { id: "s2", label: "Server instance", sub: "another node", col: 3, row: 0, kind: "service" },
        { id: "b", label: "Browser B", sub: "teammate", col: 4, row: 0, kind: "client" },
        { id: "gh", label: "GitHub OAuth", sub: "sign-in · repo import", col: 1, row: 2, kind: "external" },
      ],
      edges: [
        { from: "a", to: "s1", label: "Yjs update" },
        { from: "a", to: "idb", dashed: true },
        { from: "s1", to: "redis", label: "persist first" },
        { from: "redis", to: "s2", label: "pub/sub" },
        { from: "s2", to: "b", label: "broadcast" },
        { from: "s1", to: "gh", dashed: true },
      ],
    },
    shots: [
      { src: "/projects/SyncForge/dashboard.webp", caption: "Create, import or reopen a workspace", device: "desktop" },
      { src: "/projects/SyncForge/branches.webp", caption: "Branches, commits and pull requests", device: "desktop" },
      { src: "/projects/SyncForge/ai-drafts.webp", caption: "AI drafts that never touch the shared file until accepted", device: "desktop" },
      { src: "/projects/SyncForge/command-palette.webp", caption: "Ctrl/Cmd+K command palette", device: "desktop" },
    ],
  },

  Lantern: {
    tagline: "Distributed tracing built from scratch — SDK, collector and dashboard.",
    problem:
      "When a checkout is slow, which service is to blame? Lantern follows a request across services and shows every span on a waterfall, so the slow hop is obvious.",
    highlights: [
      { title: "Custom Node.js SDK", body: "Propagates trace context with AsyncLocalStorage and batches spans to the collector." },
      { title: "Serverless ingest", body: "A Cloudflare Worker validates project-scoped ingest keys (stored as SHA-256 hashes) and writes spans idempotently to D1." },
      { title: "Guard-railed", body: "Per-project monthly quotas, a global daily limit, input-size validation and a cron retention job." },
      { title: "Public demo", body: "The /demo route ships synthetic traces as static data — isolated from private accounts." },
    ],
    diagram: {
      title: "Deployed Cloudflare MVP",
      nodes: [
        { id: "svc", label: "Node.js service", sub: "Lantern SDK", col: 0, row: 0, kind: "client" },
        { id: "owner", label: "Owner browser", sub: "sign-in · trace APIs", col: 0, row: 2, kind: "client" },
        { id: "worker", label: "Cloudflare Worker", sub: "ingest · auth · API", col: 1, row: 1, kind: "service" },
        { id: "d1", label: "Cloudflare D1", sub: "projects · spans · quotas", col: 2, row: 1, kind: "data" },
        { id: "cron", label: "Retention cron", sub: "daily", col: 2, row: 0, kind: "external" },
        { id: "dash", label: "React dashboard", sub: "search · waterfall", col: 2, row: 2, kind: "client" },
      ],
      edges: [
        { from: "svc", to: "worker", label: "POST /spans" },
        { from: "owner", to: "worker", label: "session" },
        { from: "worker", to: "d1" },
        { from: "cron", to: "d1", dashed: true },
        { from: "worker", to: "dash", label: "assets" },
      ],
    },
    shots: [
      { src: "/projects/Lantern/traces.webp", caption: "Trace list with error highlighting (public demo data)", device: "desktop" },
      { src: "/projects/Lantern/waterfall.webp", caption: "Span waterfall — the payment service is the slow hop", device: "desktop" },
    ],
  },

  VaultStream: {
    tagline: "A ledger and payments API that takes money correctness seriously.",
    problem:
      "Moving money means every transfer must balance, retries must never double-charge, and you must be able to prove it later. VaultStream demonstrates those patterns end to end (educational demo — not a real financial service).",
    highlights: [
      { title: "Double-entry ledger", body: "Every transfer writes balanced journal entries in a single database transaction, with reconciliation checks." },
      { title: "Idempotency", body: "Request idempotency keys and duplicate-reference protection make retries safe." },
      { title: "Security", body: "JWT auth, role-based admin, logout token revocation, login throttling, transfer limits and velocity checks." },
      { title: "Operable", body: "Flyway migrations, health endpoints, metrics and production safeguards that disable risky operations by default." },
    ],
    diagram: {
      title: "A transfer request",
      nodes: [
        { id: "dash", label: "React dashboard", sub: "TypeScript · Tailwind", col: 0, row: 1, kind: "client" },
        { id: "api", label: "Spring Boot API", sub: "Java 17", col: 1, row: 1, kind: "service" },
        { id: "jwt", label: "JWT security", sub: "roles · revocation", col: 2, row: 0, kind: "service" },
        { id: "txn", label: "Transaction service", sub: "limits · velocity", col: 2, row: 2, kind: "service" },
        { id: "ledger", label: "Double-entry ledger", sub: "balanced journals", col: 3, row: 1, kind: "service" },
        { id: "idem", label: "Idempotency records", sub: "safe retries", col: 3, row: 3, kind: "service" },
        { id: "db", label: "PostgreSQL", sub: "Flyway migrations", col: 4, row: 2, kind: "data" },
      ],
      edges: [
        { from: "dash", to: "api", label: "POST /transfer" },
        { from: "api", to: "jwt", label: "validate" },
        { from: "api", to: "txn" },
        { from: "txn", to: "ledger" },
        { from: "txn", to: "idem" },
        { from: "ledger", to: "db", label: "one tx" },
        { from: "idem", to: "db" },
      ],
    },
    shots: [],
  },

  "redblue-room": {
    tagline: "Three AI agents attack, defend and referee — none can finish alone.",
    problem:
      "Security fixes often look done but don't hold. Here a Red agent exploits a deliberately vulnerable app, a Blue agent detects and patches, and a Referee refuses to certify any fix until a smarter Red fails to break it again.",
    highlights: [
      { title: "The challenge loop", body: "Blue's first XSS patch strips <script>; Red bypasses it with an event handler, the Referee challenges, and Blue escalates to output encoding." },
      { title: "Agent-to-agent protocol", body: "Human-readable messages plus a JSON envelope (type, case_id, to, cc, round) — @mentions deliver, `to` decides who acts." },
      { title: "Transport-agnostic", body: "The same agent code runs in a real Band room or on local asyncio queues with zero credentials." },
      { title: "Live dashboard", body: "Diwali-themed: each agent is a diya that lights up as it acts, one lamp per issue once its fix holds." },
    ],
    diagram: {
      title: "Attack · defend · verify",
      nodes: [
        { id: "you", label: "You", sub: "@Red scan …", col: 0, row: 1, kind: "client" },
        { id: "red", label: "Red Agent", sub: "SQLi · XSS · IDOR", col: 1, row: 0, kind: "agent" },
        { id: "target", label: "Vulnerable target", sub: "127.0.0.1 · hot reload", col: 2, row: 1, kind: "data" },
        { id: "blue", label: "Blue Agent", sub: "detect · patch", col: 3, row: 0, kind: "agent" },
        { id: "ref", label: "Referee Agent", sub: "verdict · challenge", col: 3, row: 2, kind: "agent" },
        { id: "dash", label: "Live dashboard", sub: "events", col: 1, row: 2, kind: "external" },
      ],
      edges: [
        { from: "you", to: "red" },
        { from: "red", to: "target", label: "exploit" },
        { from: "red", to: "blue", label: "findings" },
        { from: "blue", to: "target", label: "patch" },
        { from: "blue", to: "ref", label: "cc" },
        { from: "ref", to: "red", label: "retest", dashed: true },
        { from: "ref", to: "dash", dashed: true },
      ],
    },
    shots: [
      { src: "/projects/redblue-room/dashboard.webp", caption: "A full run: 3 found, 3 detected, 3 fixes held after 2 rounds", device: "desktop" },
      { src: "/projects/redblue-room/try-it.webp", caption: "Try it yourself mode", device: "desktop" },
    ],
  },

  KanakkuPillai: {
    tagline: "A voice-first credit book for Tamil Nadu's neighbourhood shops.",
    problem:
      "India's kirana shops run on credit kept in paper notebooks. At the counter, with goods in one hand and cash in the other, nobody types Tamil on a phone — entries are skipped or written from memory, and money is lost.",
    highlights: [
      { title: "Just speak", body: "“முருகன் அண்ணனுக்கு ரெண்டு கிலோ அரிசி, நூத்தி இருபது ரூபா, கடன்” saves a ₹120 credit for Murugan." },
      { title: "Never guesses with money", body: "Missing amounts, similar names or shaky readings trigger a question — nothing is saved until it is sure." },
      { title: "Tamil-aware parsing", body: "Tamil number words, colloquial forms and a phonetic key so முருகன், Murugan and murukan all match." },
      { title: "Works offline", body: "The ledger lives in the browser; typing and a number pad still work without a mic." },
    ],
    diagram: {
      title: "From voice to ledger",
      nodes: [
        { id: "mic", label: "Microphone", sub: "ta-IN / en-IN", col: 0, row: 1, kind: "device" },
        { id: "speech", label: "Web Speech API", sub: "3 alternatives", col: 1, row: 1, kind: "external" },
        { id: "parse", label: "parseUtterance()", sub: "numbers · translit · match", col: 2, row: 0, kind: "service" },
        { id: "engine", label: "engine.step()", sub: "asks until sure", col: 3, row: 1, kind: "service" },
        { id: "ledger", label: "Ledger", sub: "localStorage", col: 4, row: 0, kind: "data" },
        { id: "tts", label: "speechSynthesis", sub: "Tamil + English reply", col: 4, row: 2, kind: "external" },
      ],
      edges: [
        { from: "mic", to: "speech" },
        { from: "speech", to: "parse", label: "pickBest()" },
        { from: "parse", to: "engine", label: "intent" },
        { from: "engine", to: "ledger", label: "save" },
        { from: "engine", to: "tts", label: "reply" },
      ],
    },
    shots: [
      { src: "/projects/KanakkuPillai/home-tamil.webp", caption: "Tap and speak — in Tamil", device: "mobile" },
      { src: "/projects/KanakkuPillai/ledger-tamil.webp", caption: "Credit book with sample data", device: "mobile" },
      { src: "/projects/KanakkuPillai/ledger-english.webp", caption: "Same ledger in English", device: "mobile" },
    ],
  },

  NexaGuard: {
    tagline: "An AI-powered personal finance guardian.",
    problem:
      "Personal finance apps show you charts after the fact. NexaGuard checks every new transaction for fraud as it lands, keeps budgets honest and pulls live bank data through India's Account Aggregator network.",
    highlights: [
      { title: "ML fraud detection", body: "An Isolation Forest scores every transaction on amount, timing, location, frequency and merchant category, with a 0–100% confidence." },
      { title: "Indian banking", body: "Consent-driven bank data via the Setu Account Aggregator API." },
      { title: "Bill Matrix", body: "Calendar of recurring payments that flags price hikes and helps cancel unwanted subscriptions." },
      { title: "Live markets & budgets", body: "Crypto and stock prices refresh every 30s; budget bars warn before you overspend." },
    ],
    diagram: {
      title: "Three services, one dashboard",
      nodes: [
        { id: "web", label: "React frontend", sub: "Tailwind · Recharts", col: 0, row: 1, kind: "client" },
        { id: "api", label: "Express API", sub: "JWT · REST", col: 1, row: 1, kind: "service" },
        { id: "db", label: "PostgreSQL", sub: "users · txns · budgets", col: 2, row: 0, kind: "data" },
        { id: "ml", label: "Flask ML service", sub: "Isolation Forest", col: 2, row: 2, kind: "service" },
        { id: "ext", label: "External APIs", sub: "Setu · CoinGecko · Alpha Vantage", col: 3, row: 1, kind: "external" },
      ],
      edges: [
        { from: "web", to: "api", label: "Axios" },
        { from: "api", to: "db" },
        { from: "api", to: "ml", label: "score txn" },
        { from: "api", to: "ext" },
      ],
    },
    shots: [],
  },

  Kairos: {
    tagline: "A habit tracker that turns your routine into an RPG.",
    problem:
      "Habit apps are easy to abandon. Kairos makes consistency feel like progress in a game — XP, levels, streaks and unlockable rewards.",
    highlights: [
      { title: "RPG progression", body: "Complete habits to earn XP and level up." },
      { title: "Perfect-day streaks", body: "An overall streak rewards finishing every task in a day." },
      { title: "Heatmap analytics", body: "A LeetCode-style activity heatmap of your consistency." },
      { title: "Published", body: "Available on APKPure, Aptoide and Huawei AppGallery, with Supabase cloud sync." },
    ],
    diagram: {
      title: "Mobile app + Supabase",
      nodes: [
        { id: "app", label: "Expo app", sub: "React Native · TypeScript", col: 0, row: 1, kind: "client" },
        { id: "xp", label: "XP & streak engine", sub: "levels · perfect days", col: 1, row: 0, kind: "service" },
        { id: "heat", label: "Heatmap", sub: "dayjs analytics", col: 1, row: 2, kind: "service" },
        { id: "notif", label: "Expo Notifications", sub: "native reminders", col: 2, row: 2, kind: "external" },
        { id: "auth", label: "Supabase Auth", col: 2, row: 0, kind: "external" },
        { id: "db", label: "Supabase DB", sub: "Postgres + RLS", col: 3, row: 1, kind: "data" },
      ],
      edges: [
        { from: "app", to: "xp" },
        { from: "app", to: "heat" },
        { from: "heat", to: "notif", dashed: true },
        { from: "xp", to: "auth" },
        { from: "auth", to: "db", label: "sync" },
      ],
    },
    shots: [],
  },

  "open-tweak": {
    tagline: "Fix accessibility on any website, from the user's side.",
    problem:
      "Over a billion people live with a disability, and most websites fail them — missing alt text, unreadable contrast, broken keyboard navigation. OpenTweak fixes those issues live in the browser, on any site.",
    highlights: [
      { title: "WCAG auto-fix", body: "Scans the live DOM and fixes missing alt text, low contrast, missing labels and focus outlines, then summarises what changed." },
      { title: "Personal profiles", body: "Color-blind, low vision, dyslexia, deaf/HoH, focus mode — set once, applied everywhere." },
      { title: "On-device AI alt text", body: "Runs the BLIP captioning model in the browser via Transformers.js + WebAssembly. No API key, no data leaves the machine." },
      { title: "Syncs settings", body: "Profiles and fix logs live in chrome.storage.sync across devices." },
    ],
    diagram: {
      title: "What happens when a page loads",
      nodes: [
        { id: "page", label: "Any webpage", sub: "DOMContentLoaded", col: 0, row: 1, kind: "client" },
        { id: "scan", label: "scanner.js", sub: "find violations", col: 1, row: 1, kind: "service" },
        { id: "ai", label: "Transformers.js", sub: "BLIP · WASM alt text", col: 2, row: 0, kind: "external" },
        { id: "fix", label: "fixer.js", sub: "aria · contrast · focus", col: 2, row: 2, kind: "service" },
        { id: "prof", label: "profiler.js", sub: "user profile CSS", col: 3, row: 1, kind: "service" },
        { id: "store", label: "chrome.storage.sync", sub: "profile · fix log", col: 4, row: 0, kind: "data" },
        { id: "popup", label: "Popup", sub: "“Fixed 4 issues”", col: 4, row: 2, kind: "client" },
      ],
      edges: [
        { from: "page", to: "scan" },
        { from: "scan", to: "fix", label: "violations" },
        { from: "scan", to: "ai", dashed: true },
        { from: "fix", to: "prof" },
        { from: "prof", to: "store", dashed: true },
        { from: "prof", to: "popup", label: "summary" },
      ],
    },
    shots: [],
  },

  PharmaChain: {
    tagline: "Counterfeit-medicine detection with RFID hardware and a live dashboard.",
    problem:
      "Fake or heat-damaged medicine is hard to spot by eye. PharmaChain tags every batch with RFID and logs each checkpoint's temperature and humidity, so a pack's journey — and any cold-chain breach — is visible.",
    highlights: [
      { title: "RFID checkpoints", body: "An ESP32 with an RFID reader scans each pack and posts its tag, temperature, humidity and location." },
      { title: "Cold-chain alerts", body: "Each scan is checked against the medicine's safe range and flagged if it falls outside." },
      { title: "Verify any pack", body: "Look up a tag to see batch, expiry, genuine/counterfeit status and every checkpoint." },
      { title: "Secured ingest", body: "The telemetry endpoint requires an API key; the dashboard sits behind Firebase Auth." },
    ],
    diagram: {
      title: "From scanner to dashboard",
      nodes: [
        { id: "esp", label: "ESP32 + RFID", sub: "tag · temp · humidity", col: 0, row: 1, kind: "device" },
        { id: "api", label: "/api/telemetry", sub: "Next.js route · API key", col: 1, row: 1, kind: "service" },
        { id: "fb", label: "Firebase RTDB", sub: "medicines · checkpoints", col: 2, row: 1, kind: "data" },
        { id: "dash", label: "Dashboard", sub: "verify · temperature graph", col: 3, row: 0, kind: "client" },
        { id: "auth", label: "Firebase Auth", col: 3, row: 2, kind: "external" },
      ],
      edges: [
        { from: "esp", to: "api", label: "POST" },
        { from: "api", to: "fb", label: "checkpoint" },
        { from: "fb", to: "dash", label: "realtime" },
        { from: "auth", to: "dash", dashed: true },
      ],
    },
    shots: [],
  },
};
