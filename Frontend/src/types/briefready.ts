export type PageRoute =
  | "workspace"
  | "analysis"
  | "past-briefs"
  | "templates"
  | "settings"
  | "help";

export type ProjectDomain =
  | "Website"
  | "Mobile App"
  | "Branding"
  | "UI/UX"
  | "General Software"
  | "E-commerce Website"
  | "Branding & Design"
  | "Marketing";

export type WorkspaceDomain =
  | "Website"
  | "Mobile App"
  | "Branding"
  | "General Software";

export type SettingsDomain =
  | "Website"
  | "Mobile App"
  | "UI/UX"
  | "General Software";

export type BriefStatus = "Ready" | "In Progress" | "Completed" | "Draft";

export type RequirementClassification =
  | "Confirmed"
  | "Unclear"
  | "Missing"
  | "Unverified";

export type ScopeStatus = "In Scope" | "Out of Scope" | "Needs Confirmation";

export type TemplateCategory =
  | "All Templates"
  | "Web Development"
  | "Mobile Applications"
  | "Branding & Design"
  | "Marketing"
  | "General Projects";

export type DetailLevel = "Concise" | "Balanced" | "Detailed";

export interface RequirementItem {
  id: string;
  title: string;
  description: string;
  classification: RequirementClassification;
  evidenceQuote?: string;
  explanation?: string;
  sourceSpan?: { start: number; end: number };
  messageId?: string;
}

export interface ScopeLedgerItem {
  id: string;
  item: string;
  status: ScopeStatus;
  notes: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority?: "P0" | "P1" | "P2";
  sourceType?: "Requested" | "Suggested";
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  reason: string;
  answered: boolean;
  answer?: string;
  priority?: "P0" | "P1" | "P2";
}

export interface ProjectBrief {
  id: string;
  title: string;
  subtitle: string;
  domain: ProjectDomain;
  status: BriefStatus;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  clientMessage: string;
  isDraftFromBackendMissing?: boolean;
  sourceLabel?: "Sample Brief" | "Local Draft" | "From Template" | "AI Analysis";
  requirements: RequirementItem[];
  scopeLedger: ScopeLedgerItem[];
  deliverables: DeliverableItem[];
  clarificationQuestions: ClarificationQuestion[];
}

export interface BriefTemplate {
  id: string;
  title: string;
  description: string;
  category: Exclude<TemplateCategory, "All Templates">;
  domain: ProjectDomain;
  iconKey:
    | "cart"
    | "briefcase"
    | "dumbbell"
    | "nib"
    | "chart"
    | "code"
    | "custom";
  isCustom?: boolean;
  sampleRequest: string;
  includedSections: string[];
  defaultRequirements: Omit<RequirementItem, "id">[];
  defaultDeliverables: Omit<DeliverableItem, "id">[];
  defaultQuestions: Omit<ClarificationQuestion, "id">[];
  defaultScopeLedger: Omit<ScopeLedgerItem, "id">[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfile {
  displayName: string;
  email: string;
  workspaceLabel: string;
}

export interface AppSettings {
  profile: UserProfile;
  appearance: "light" | "dark";
  defaultDomain: SettingsDomain;
  includeClientQuotes: boolean;
  includeSuggestedDeliverables: boolean;
  displayClarificationQuestions: boolean;
  detailLevel: DetailLevel;
  updatedAt?: string | null;
}

export interface StorageStats {
  storageEngine: string;
  databaseBytes: number;
  briefsCount: number;
  customTemplatesCount: number;
  builtInTemplatesCount: number;
  settingsPersisted: boolean;
}

export interface AppInfo {
  appName: string;
  version: string;
  storageEngine: string;
  geminiModel: string;
  geminiConfigured: boolean;
  authMode: string;
}

export interface HelpTopic {
  id: string;
  title: string;
  iconKey:
    | "activity"
    | "confirmed"
    | "unclear"
    | "missing"
    | "unverified"
    | "ledger"
    | "deliverables"
    | "questions"
    | "save";
  summary: string;
  steps: string[];
  tip: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: "success" | "info" | "warning";
}
