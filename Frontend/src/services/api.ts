import type {
  AppInfo,
  AppSettings,
  BriefTemplate,
  DetailLevel,
  ProjectBrief,
  RequirementClassification,
  ScopeStatus,
  StorageStats,
  TemplateCategory,
  WorkspaceDomain,
} from "../types/briefready";
import { maskPiiWithMap, unmaskText } from "../utils/pii";
import { uid } from "../utils/storage";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? "https://briefready-backend-5gfd.onrender.com"
    : "http://localhost:8000")
).replace(/\/+$/, "");

const SESSION_STORAGE_KEY = "briefready_session_id_v1";

export function getWorkspaceSessionId(): string {
  try {
    const existing = localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.trim()) return existing;
    const generated =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "default";
  }
}

interface BackendOverview {
  project_title: string;
  project_summary: string;
  project_domain: WorkspaceDomain;
  main_objective: string;
}

interface BackendRequirement {
  id: string;
  title: string;
  description: string;
  classification: RequirementClassification;
  source_quote: string | null;
  explanation: string;
  source_span?: { start: number; end: number } | null;
  message_id?: string | null;
}

interface BackendDeliverable {
  id: string;
  title: string;
  description: string;
  priority: "P0" | "P1" | "P2";
  source_type: "Requested" | "Suggested";
  completed: boolean;
}

interface BackendQuestion {
  id: string;
  question: string;
  priority: "P0" | "P1" | "P2";
  reason: string;
}

interface BackendScopeItem {
  id: string;
  item: string;
  status: ScopeStatus;
  notes: string;
}

export interface AnalyzeApiResponse {
  original_message: string;
  overview: BackendOverview;
  requirements: BackendRequirement[];
  deliverables: BackendDeliverable[];
  clarification_questions: BackendQuestion[];
  scope_ledger: BackendScopeItem[];
  verification_summary: {
    verified_quotes: number;
    downgraded_to_unverified: number;
    stripped_unverified_quotes: number;
  };
  model_used: string;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: string };
    if (first?.msg) return first.msg;
  }
  return fallback;
}

export async function analyzeClientRequest(
  clientMessage: string,
  projectDomain: WorkspaceDomain,
  options?: { maskPii?: boolean; detailLevel?: DetailLevel }
): Promise<ProjectBrief> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 75000);

  const piiResult = options?.maskPii
    ? maskPiiWithMap(clientMessage)
    : { maskedText: clientMessage, replacements: [] };

  try {
    const response = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Session-ID": getWorkspaceSessionId(),
      },
      body: JSON.stringify({
        client_message: piiResult.maskedText,
        project_domain: projectDomain,
        detail_level: options?.detailLevel ?? "Balanced",
      }),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const fallback =
        response.status === 503
          ? "Gemini is temporarily experiencing high demand. Please try again shortly."
          : `Analysis failed with status ${response.status}.`;
      const msg = extractErrorMessage(data, fallback);
      throw new Error(msg);
    }

    const result = data as AnalyzeApiResponse;
    const now = new Date().toISOString();
    const restoredMessage =
      piiResult.replacements.length > 0
        ? clientMessage
        : result.original_message;

    return {
      id: uid("brief"),
      title: result.overview.project_title,
      subtitle: result.overview.project_summary,
      domain: result.overview.project_domain,
      status: "Ready",
      createdAt: now,
      updatedAt: now,
      clientMessage: restoredMessage,
      isDraftFromBackendMissing: false,
      sourceLabel: "AI Analysis",
      requirements: result.requirements.map((r) => {
        const quote = r.source_quote
          ? unmaskText(r.source_quote, piiResult.replacements)
          : undefined;
        let span = r.source_span ?? undefined;
        if (piiResult.replacements.length > 0 && quote) {
          const idx = restoredMessage.indexOf(quote);
          span = idx !== -1 ? { start: idx, end: idx + quote.length } : undefined;
        }
        return {
          id: r.id || uid("req"),
          title: r.title,
          description: unmaskText(r.description, piiResult.replacements),
          classification: r.classification,
          evidenceQuote: quote,
          explanation: unmaskText(r.explanation, piiResult.replacements),
          sourceSpan: span,
          messageId: r.message_id ?? undefined,
        };
      }),
      scopeLedger: result.scope_ledger.map((s) => ({
        id: s.id || uid("scope"),
        item: s.item,
        status: s.status,
        notes: s.notes,
      })),
      deliverables: result.deliverables.map((d) => ({
        id: d.id || uid("del"),
        title: d.title,
        description: d.description,
        completed: false,
        priority: d.priority,
        sourceType: d.source_type,
      })),
      clarificationQuestions: result.clarification_questions.map((q) => ({
        id: q.id || uid("q"),
        question: q.question,
        reason: `[${q.priority}] ${q.reason}`,
        answered: false,
        priority: q.priority,
      })),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        "The analysis request timed out. Please check the backend and try again."
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        `Cannot reach the BriefReady backend at ${API_BASE_URL}. Make sure FastAPI is running.`
      );
    }
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Unexpected error while analyzing the request.");
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function fetchBriefsFromBackend(): Promise<ProjectBrief[]> {
  const response = await fetch(`${API_BASE_URL}/api/briefs`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      "X-Session-ID": getWorkspaceSessionId(),
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, `Failed to load briefs (${response.status}).`)
    );
  }
  const list = (data as { briefs?: ProjectBrief[] })?.briefs;
  return Array.isArray(list) ? list : [];
}

export async function saveBriefToBackend(
  brief: ProjectBrief
): Promise<ProjectBrief> {
  const response = await fetch(
    `${API_BASE_URL}/api/briefs/${encodeURIComponent(brief.id)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Session-ID": getWorkspaceSessionId(),
      },
      body: JSON.stringify(brief),
    }
  );
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, `Failed to save brief (${response.status}).`)
    );
  }
  return data as ProjectBrief;
}

export async function duplicateBriefOnBackend(
  briefId: string
): Promise<ProjectBrief> {
  const response = await fetch(
    `${API_BASE_URL}/api/briefs/${encodeURIComponent(briefId)}/duplicate`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "X-Session-ID": getWorkspaceSessionId(),
      },
    }
  );
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        `Failed to duplicate brief (${response.status}).`
      )
    );
  }
  return data as ProjectBrief;
}

export async function deleteBriefOnBackend(briefId: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/briefs/${encodeURIComponent(briefId)}`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        "X-Session-ID": getWorkspaceSessionId(),
      },
    }
  );
  if (!response.ok && response.status !== 404) {
    const data = await response.json().catch(() => null);
    throw new Error(
      extractErrorMessage(data, `Failed to delete brief (${response.status}).`)
    );
  }
}

export async function clearBriefsOnBackend(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/briefs`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      "X-Session-ID": getWorkspaceSessionId(),
    },
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(
      extractErrorMessage(data, `Failed to clear briefs (${response.status}).`)
    );
  }
}

export interface FetchTemplatesParams {
  q?: string;
  category?: TemplateCategory;
}

export type CreateTemplatePayload = Omit<
  BriefTemplate,
  "id" | "isCustom" | "createdAt" | "updatedAt"
> & {
  id?: string;
};

export type UpdateTemplatePayload = Partial<
  Omit<BriefTemplate, "id" | "isCustom" | "createdAt" | "updatedAt">
>;

export async function fetchTemplatesFromBackend(
  params?: FetchTemplatesParams
): Promise<BriefTemplate[]> {
  const searchParams = new URLSearchParams();
  if (params?.q && params.q.trim()) {
    searchParams.set("q", params.q.trim());
  }
  if (params?.category && params.category !== "All Templates") {
    searchParams.set("category", params.category);
  }
  const query = searchParams.toString();
  const url = `${API_BASE_URL}/api/templates${query ? `?${query}` : ""}`;

  const response = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, `Failed to load templates (${response.status}).`)
    );
  }
  const list = (data as { templates?: BriefTemplate[] })?.templates;
  return Array.isArray(list) ? list : [];
}

export async function createTemplateOnBackend(
  payload: CreateTemplatePayload
): Promise<BriefTemplate> {
  const response = await fetch(`${API_BASE_URL}/api/templates`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        `Failed to create template (${response.status}).`
      )
    );
  }
  return data as BriefTemplate;
}

export async function updateTemplateOnBackend(
  templateId: string,
  payload: UpdateTemplatePayload
): Promise<BriefTemplate> {
  const response = await fetch(
    `${API_BASE_URL}/api/templates/${encodeURIComponent(templateId)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Session-ID": getWorkspaceSessionId(),
      },
      body: JSON.stringify(payload),
    }
  );
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        `Failed to update template (${response.status}).`
      )
    );
  }
  return data as BriefTemplate;
}

export async function deleteTemplateOnBackend(
  templateId: string
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/templates/${encodeURIComponent(templateId)}`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        "X-Session-ID": getWorkspaceSessionId(),
      },
    }
  );
  if (!response.ok && response.status !== 404) {
    const data = await response.json().catch(() => null);
    throw new Error(
      extractErrorMessage(
        data,
        `Failed to delete template (${response.status}).`
      )
    );
  }
}

export type SettingsUpdatePayload = Partial<
  Omit<AppSettings, "profile" | "updatedAt">
> & {
  profile?: Partial<AppSettings["profile"]>;
};

export async function fetchSettingsFromBackend(): Promise<AppSettings> {
  const response = await fetch(`${API_BASE_URL}/api/settings`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, `Failed to load settings (${response.status}).`)
    );
  }
  return data as AppSettings;
}

export async function saveSettingsToBackend(
  payload: SettingsUpdatePayload
): Promise<AppSettings> {
  const response = await fetch(`${API_BASE_URL}/api/settings`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, `Failed to save settings (${response.status}).`)
    );
  }
  return data as AppSettings;
}

export async function resetSettingsOnBackend(): Promise<AppSettings> {
  const response = await fetch(`${API_BASE_URL}/api/settings/reset`, {
    method: "POST",
    headers: { Accept: "application/json" },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        `Failed to reset settings (${response.status}).`
      )
    );
  }
  return data as AppSettings;
}

export async function fetchStorageStatsFromBackend(): Promise<StorageStats> {
  const response = await fetch(`${API_BASE_URL}/api/settings/storage`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        `Failed to load storage stats (${response.status}).`
      )
    );
  }
  return data as StorageStats;
}

export async function fetchAppInfoFromBackend(): Promise<AppInfo> {
  const response = await fetch(`${API_BASE_URL}/api/settings/info`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(
        data,
        `Failed to load application info (${response.status}).`
      )
    );
  }
  return data as AppInfo;
}
