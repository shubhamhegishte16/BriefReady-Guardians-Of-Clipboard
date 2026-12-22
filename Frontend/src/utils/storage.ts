import {
  DEFAULT_SETTINGS,
  DEFAULT_TEMPLATES,
  INITIAL_SAMPLE_BRIEFS,
} from "../data/seedData";
import type {
  AppSettings,
  BriefTemplate,
  ProjectBrief,
  ProjectDomain,
} from "../types/briefready";

const KEYS = {
  briefs: "briefready_briefs_v1",
  templates: "briefready_custom_templates_v1",
  settings: "briefready_settings_v1",
  initialized: "briefready_initialized_v1",
};

export function loadBriefs(): ProjectBrief[] {
  try {
    const initialized = localStorage.getItem(KEYS.initialized);
    const raw = localStorage.getItem(KEYS.briefs);
    if (!initialized && !raw) {
      localStorage.setItem(KEYS.initialized, "true");
      localStorage.setItem(KEYS.briefs, JSON.stringify(INITIAL_SAMPLE_BRIEFS));
      return INITIAL_SAMPLE_BRIEFS;
    }
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return INITIAL_SAMPLE_BRIEFS;
  }
}

const IDB_NAME = "briefready_db";
const IDB_VERSION = 1;
const IDB_STORE = "briefs";

function openBriefsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }
    const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

export async function syncBriefsToIndexedDB(briefs: ProjectBrief[]): Promise<void> {
  try {
    const db = await openBriefsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      store.clear();
      briefs.forEach((brief) => {
        store.put(brief);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Gracefully fall back to localStorage if IndexedDB is unavailable
  }
}

export async function loadBriefsFromIndexedDB(): Promise<ProjectBrief[] | null> {
  try {
    const db = await openBriefsDB();
    const items = await new Promise<ProjectBrief[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as ProjectBrief[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    items.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    return items;
  } catch {
    return null;
  }
}

export function saveBriefs(briefs: ProjectBrief[]): void {
  try {
    localStorage.setItem(KEYS.initialized, "true");
    localStorage.setItem(KEYS.briefs, JSON.stringify(briefs));
  } catch {
    // Ignore quota errors gracefully
  }
  void syncBriefsToIndexedDB(briefs);
}

export function dedupeTemplatesById(templates: BriefTemplate[]): BriefTemplate[] {
  const seen = new Set<string>();
  const unique: BriefTemplate[] = [];
  for (const tpl of templates) {
    if (!tpl || !tpl.id || seen.has(tpl.id)) continue;
    seen.add(tpl.id);
    unique.push(tpl);
  }
  return unique;
}

export function loadCustomTemplates(): BriefTemplate[] {
  try {
    const raw = localStorage.getItem(KEYS.templates);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? dedupeTemplatesById(parsed) : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplates(templates: BriefTemplate[]): void {
  try {
    const unique = dedupeTemplatesById(templates);
    localStorage.setItem(KEYS.templates, JSON.stringify(unique));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function hasStoredLocalSettings(): boolean {
  try {
    return localStorage.getItem(KEYS.settings) !== null;
  } catch {
    return false;
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      profile: {
        ...DEFAULT_SETTINGS.profile,
        ...(parsed.profile ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function clearAllBriefHistory(): void {
  try {
    localStorage.setItem(KEYS.initialized, "true");
    localStorage.setItem(KEYS.briefs, JSON.stringify([]));
  } catch {
    // Ignore
  }
  void syncBriefsToIndexedDB([]);
}

export function getBriefReadyStorageBytes(): number {
  try {
    let total = 0;
    Object.values(KEYS).forEach((key) => {
      const value = localStorage.getItem(key);
      if (value) {
        total += key.length + value.length;
      }
    });
    return total * 2; // Approximate UTF-16 byte count
  } catch {
    return 0;
  }
}

export function formatStorageSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getAllTemplates(
  custom: BriefTemplate[],
  builtIn: BriefTemplate[] = DEFAULT_TEMPLATES
): BriefTemplate[] {
  return dedupeTemplatesById([...builtIn, ...custom]);
}

export function uid(prefix = "id"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createDraftBriefFromRequest(
  message: string,
  domain: ProjectDomain
): ProjectBrief {
  const now = new Date().toISOString();
  const trimmed = message.trim();
  const firstLine = trimmed.split(/[.!?\n]/)[0]?.trim() || "New Project Brief";
  const shortTitle =
    firstLine.length > 48 ? `${firstLine.slice(0, 48).trim()}…` : firstLine;
  const snippet =
    trimmed.length > 64 ? `${trimmed.slice(0, 64).trim()}…` : trimmed;

  return {
    id: uid("brief"),
    title: shortTitle,
    subtitle: snippet,
    domain,
    status: "Draft",
    createdAt: now,
    updatedAt: now,
    clientMessage: trimmed,
    isDraftFromBackendMissing: true,
    sourceLabel: "Local Draft",
    requirements: [],
    scopeLedger: [],
    deliverables: [],
    clarificationQuestions: [],
  };
}

export function createBriefFromTemplate(template: BriefTemplate): ProjectBrief {
  const now = new Date().toISOString();
  return {
    id: uid("brief"),
    title: template.title,
    subtitle: template.description,
    domain: template.domain,
    status: "Draft",
    createdAt: now,
    updatedAt: now,
    clientMessage: template.sampleRequest,
    sourceLabel: "From Template",
    requirements: template.defaultRequirements.map((r) => ({
      ...r,
      id: uid("req"),
    })),
    scopeLedger: template.defaultScopeLedger.map((s) => ({
      ...s,
      id: uid("scope"),
    })),
    deliverables: template.defaultDeliverables.map((d) => ({
      ...d,
      id: uid("del"),
    })),
    clarificationQuestions: template.defaultQuestions.map((q) => ({
      ...q,
      id: uid("q"),
    })),
  };
}

export function formatBriefAsMarkdown(
  brief: ProjectBrief,
  settings: AppSettings
): string {
  const lines: string[] = [
    `# ${brief.title}`,
    `**Domain:** ${brief.domain}  |  **Status:** ${brief.status}  |  **Updated:** ${formatDate(brief.updatedAt)}`,
    "",
    "## Original Client Message",
    brief.clientMessage || "_No client message provided._",
    "",
    "## Requirements",
  ];

  if (brief.requirements.length === 0) {
    lines.push("_No requirements recorded yet._");
  } else {
    brief.requirements.forEach((req) => {
      lines.push(`- **[${req.classification}] ${req.title}** — ${req.description}`);
      if (settings.includeClientQuotes && req.evidenceQuote) {
        lines.push(`  > "${req.evidenceQuote}"`);
      }
    });
  }

  lines.push("", "## Scope Ledger");
  if (brief.scopeLedger.length === 0) {
    lines.push("_No scope items recorded yet._");
  } else {
    brief.scopeLedger.forEach((item) => {
      lines.push(`- **[${item.status}]** ${item.item}${item.notes ? ` — ${item.notes}` : ""}`);
    });
  }

  if (settings.includeSuggestedDeliverables) {
    lines.push("", "## Deliverables");
    if (brief.deliverables.length === 0) {
      lines.push("_No deliverables recorded yet._");
    } else {
      brief.deliverables.forEach((d) => {
        lines.push(`- [${d.completed ? "x" : " "}] **${d.title}** — ${d.description}`);
      });
    }
  }

  if (settings.displayClarificationQuestions) {
    lines.push("", "## Clarification Questions");
    if (brief.clarificationQuestions.length === 0) {
      lines.push("_No open clarification questions._");
    } else {
      brief.clarificationQuestions.forEach((q, idx) => {
        lines.push(`${idx + 1}. **${q.question}**`);
        if (q.reason) lines.push(`   - _Why:_ ${q.reason}`);
        if (q.answered && q.answer) lines.push(`   - _Answer:_ ${q.answer}`);
      });
    }
  }

  return lines.join("\n");
}

export function formatClarificationMessage(brief: ProjectBrief): string {
  const openQuestions = brief.clarificationQuestions.filter((q) => !q.answered);
  const target =
    openQuestions.length > 0 ? openQuestions : brief.clarificationQuestions;

  if (target.length === 0) {
    return `Hi! Everything looks clear for "${brief.title}". Ready to proceed whenever you are.`;
  }

  const groups: Record<"P0" | "P1" | "P2" | "Other", typeof target> = {
    P0: [],
    P1: [],
    P2: [],
    Other: [],
  };

  target.forEach((q) => {
    const prio =
      q.priority ??
      (q.reason.match(/^\[(P0|P1|P2)\]/)?.[1] as "P0" | "P1" | "P2" | undefined);
    if (prio === "P0" || prio === "P1" || prio === "P2") {
      groups[prio].push(q);
    } else {
      groups.Other.push(q);
    }
  });

  const lines: string[] = [
    `Hi! Thanks for sharing the details for *${brief.title}*.`,
    "Before we lock in the scope, timeline, and estimate, could you clarify a few quick points?",
    "",
  ];

  const labels: { key: keyof typeof groups; heading: string }[] = [
    { key: "P0", heading: "Critical (Needed to Start — P0)" },
    { key: "P1", heading: "Important Implementation Details (P1)" },
    { key: "P2", heading: "Additional Refinements (P2)" },
    { key: "Other", heading: "Questions" },
  ];

  let idx = 1;
  labels.forEach(({ key, heading }) => {
    if (groups[key].length === 0) return;
    lines.push(`*${heading}:*`);
    groups[key].forEach((q) => {
      lines.push(`${idx}. ${q.question}`);
      idx += 1;
    });
    lines.push("");
  });

  lines.push("Once you confirm these, I'll share the finalized plan and next steps.");
  return lines.join("\n");
}

export function downloadBriefAsJson(brief: ProjectBrief): void {
  const slug =
    brief.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "project-brief";
  const blob = new Blob([JSON.stringify(brief, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `briefready-${slug}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
