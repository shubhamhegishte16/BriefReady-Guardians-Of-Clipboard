import {
  Check,
  ChevronDown,
  ChevronRight,
  Database,
  Globe,
  Info,
  LayoutGrid,
  Lock,
  Moon,
  Palette,
  PenTool,
  Pencil,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Trash2,
  User,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DecorativeShapes } from "../components/layout/DecorativeShapes";
import { TopHeaderActions } from "../components/layout/TopHeaderActions";
import { Modal } from "../components/ui/Modal";
import { ToggleSwitch } from "../components/ui/ToggleSwitch";
import {
  fetchAppInfoFromBackend,
  fetchStorageStatsFromBackend,
} from "../services/api";
import type {
  AppInfo,
  AppSettings,
  DetailLevel,
  PageRoute,
  SettingsDomain,
  StorageStats,
} from "../types/briefready";
import {
  formatStorageSize,
  getBriefReadyStorageBytes,
  getInitials,
} from "../utils/storage";

interface SettingsPageProps {
  settings: AppSettings;
  briefsCount: number;
  onNavigate: (route: PageRoute) => void;
  onOpenMobileMenu: () => void;
  onSaveSettings: (next: AppSettings) => Promise<boolean> | boolean;
  onResetSettings: () => Promise<void> | void;
  onPreviewAppearance: (mode: "light" | "dark") => void;
  onClearHistory: () => Promise<void> | void;
}

const SETTINGS_DOMAINS: { value: SettingsDomain; icon: typeof Globe }[] = [
  { value: "Website", icon: Globe },
  { value: "Mobile App", icon: Smartphone },
  { value: "UI/UX", icon: PenTool },
  { value: "General Software", icon: LayoutGrid },
];

const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // Typical 5 MB browser localStorage quota

export function SettingsPage({
  settings,
  briefsCount,
  onNavigate,
  onOpenMobileMenu,
  onSaveSettings,
  onResetSettings,
  onPreviewAppearance,
  onClearHistory,
}: SettingsPageProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [nameInput, setNameInput] = useState(settings.profile.displayName);
  const [emailInput, setEmailInput] = useState(settings.profile.email);
  const [emailError, setEmailError] = useState("");

  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<"privacy" | "app" | null>(null);

  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);

  const savedAppearanceRef = useRef<"light" | "dark">(settings.appearance);

  useEffect(() => {
    setDraft(settings);
    setNameInput(settings.profile.displayName);
    setEmailInput(settings.profile.email);
    setIsDirty(false);
    savedAppearanceRef.current = settings.appearance;
  }, [settings]);

  // Restore saved theme if user previews an appearance and navigates away without saving
  useEffect(() => {
    return () => {
      onPreviewAppearance(savedAppearanceRef.current);
    };
  }, [onPreviewAppearance]);

  const refreshStorageStats = useCallback(async () => {
    try {
      const stats = await fetchStorageStatsFromBackend();
      setStorageStats(stats);
    } catch {
      setStorageStats(null);
    }
  }, []);

  const refreshAppInfo = useCallback(async () => {
    try {
      const info = await fetchAppInfoFromBackend();
      setAppInfo(info);
    } catch {
      setAppInfo(null);
    }
  }, []);

  useEffect(() => {
    void refreshStorageStats();
  }, [refreshStorageStats, briefsCount]);

  useEffect(() => {
    void refreshAppInfo();
  }, [refreshAppInfo]);

  const localStorageBytes = getBriefReadyStorageBytes();
  const displayedBytes = storageStats
    ? storageStats.databaseBytes
    : localStorageBytes;
  const displayedBriefsCount = storageStats
    ? storageStats.briefsCount
    : briefsCount;
  const storagePct = Math.min(
    100,
    Math.max(
      displayedBytes > 0 ? 4 : 0,
      (displayedBytes / STORAGE_QUOTA_BYTES) * 100
    )
  );

  const initials = getInitials(draft.profile.displayName);

  function updateDraft(patch: Partial<AppSettings>) {
    setDraft((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  }

  function handleAppearanceSelect(mode: "light" | "dark") {
    updateDraft({ appearance: mode });
    onPreviewAppearance(mode);
  }

  function handleApplyProfile() {
    const cleanedEmail = emailInput.trim();
    if (cleanedEmail && /[A-Z]/.test(cleanedEmail)) {
      setEmailError("Email address must not contain capital letters.");
      return;
    }
    if (cleanedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setEmailError(
        "Enter a valid email address with @ and no spaces (e.g. name@example.com)."
      );
      return;
    }
    setEmailError("");
    setDraft((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        displayName: nameInput.trim(),
        email: cleanedEmail,
      },
    }));
    setIsDirty(true);
    setEditProfileOpen(false);
  }

  async function handleSaveAll() {
    if (isSaving || isResetting) return;
    setIsSaving(true);
    try {
      const saved = await onSaveSettings(draft);
      if (saved) {
        savedAppearanceRef.current = draft.appearance;
        setIsDirty(false);
        void refreshStorageStats();
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleResetAll() {
    if (isSaving || isResetting) return;
    setIsResetting(true);
    try {
      await onResetSettings();
      void refreshStorageStats();
    } finally {
      setIsResetting(false);
    }
  }

  async function handleConfirmClearHistory() {
    await onClearHistory();
    setClearModalOpen(false);
    void refreshStorageStats();
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 sm:px-8 lg:px-10 pt-4 pb-8">
      <DecorativeShapes />

      <div className="relative z-10 max-w-[1160px] mx-auto">
        <TopHeaderActions
          profile={draft.profile}
          onNavigate={onNavigate}
          onOpenMobileMenu={onOpenMobileMenu}
        />

        {/* Header */}
        <header className="pt-0 pb-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1 text-xs font-semibold text-brand-accent mb-2.5">
            <SlidersHorizontal size={13} />
            <span>Preferences</span>
          </div>

          <h1 className="font-display text-[34px] sm:text-[42px] font-extrabold leading-[1.06] tracking-[-0.03em] text-ink">
            Settings
          </h1>
          <p className="mt-1 text-[15px] text-ink-secondary">
            Manage your preferences and customize your BriefReady experience.
          </p>
        </header>

        {/* 2×3 Settings Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card 1: Profile Information */}
          <section className="br-card rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand dark:text-brand-accent">
                  <User size={22} strokeWidth={2.2} />
                </span>
                <div>
                  <h2 className="font-display text-[17.5px] font-bold text-ink">
                    Profile Information
                  </h2>
                  <p className="text-[13px] text-ink-muted">
                    Your basic profile information
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setNameInput(draft.profile.displayName);
                  setEmailInput(draft.profile.email);
                  setEmailError("");
                  setEditProfileOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-accent/40 bg-brand-soft/50 px-3.5 py-1.5 text-[13px] font-semibold text-brand-accent hover:bg-brand-soft transition-colors"
              >
                <Pencil size={13} />
                <span>Edit Profile</span>
              </button>
            </div>

            <div className="flex items-center gap-5 pt-1">
              <div className="inline-flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full bg-[#9a99db] text-white font-display text-2xl font-extrabold">
                {initials ? initials : <User size={34} strokeWidth={2} />}
              </div>
              <div className="h-14 w-px bg-line hidden sm:block" />
              <div className="min-w-0">
                <p className="font-display text-[17px] font-bold text-ink truncate">
                  {draft.profile.displayName || "Guest User"}
                </p>
                <p className="text-[13.5px] text-ink-muted truncate">
                  {draft.profile.email || "Add your email in Edit Profile"}
                </p>
                <span className="mt-2 inline-flex items-center rounded-full bg-brand-soft px-3 py-0.5 text-[11.5px] font-semibold text-brand-accent">
                  {draft.profile.workspaceLabel || "Local Workspace"}
                </span>
              </div>
            </div>
          </section>

          {/* Card 2: Appearance */}
          <section className="br-card rounded-2xl p-5">
            <div className="flex items-start gap-3 mb-5">
              <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand dark:text-brand-accent">
                <Palette size={22} strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="font-display text-[17.5px] font-bold text-ink">
                  Appearance
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Choose your preferred theme
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Light Option */}
              <button
                type="button"
                onClick={() => handleAppearanceSelect("light")}
                className={`relative flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                  draft.appearance === "light"
                    ? "border-brand-accent bg-brand-soft/40 shadow-sm"
                    : "border-line bg-surface hover:border-brand-accent/35"
                }`}
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-500">
                  <Sun size={21} strokeWidth={2.2} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-bold text-ink">
                    Light
                  </span>
                  <span className="block text-[12.5px] text-ink-muted">
                    Clean and bright
                  </span>
                </span>
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    draft.appearance === "light"
                      ? "border-brand-accent"
                      : "border-line-strong"
                  }`}
                >
                  {draft.appearance === "light" && (
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-accent" />
                  )}
                </span>
              </button>

              {/* Dark Option */}
              <button
                type="button"
                onClick={() => handleAppearanceSelect("dark")}
                className={`relative flex items-center gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                  draft.appearance === "dark"
                    ? "border-brand-accent bg-brand-soft/40 shadow-sm"
                    : "border-line bg-surface hover:border-brand-accent/35"
                }`}
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand dark:text-brand-accent">
                  <Moon size={20} strokeWidth={2.2} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-bold text-ink">
                    Dark
                  </span>
                  <span className="block text-[12.5px] text-ink-muted">
                    Easy on your eyes
                  </span>
                </span>
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    draft.appearance === "dark"
                      ? "border-brand-accent"
                      : "border-line-strong"
                  }`}
                >
                  {draft.appearance === "dark" && (
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-accent" />
                  )}
                </span>
              </button>
            </div>
          </section>

          {/* Card 3: Default Project Domain */}
          <section className="br-card rounded-2xl p-5">
            <div className="flex items-start gap-3 mb-4">
              <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand dark:text-brand-accent">
                <LayoutGrid size={22} strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="font-display text-[17.5px] font-bold text-ink">
                  Default Project Domain
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Select your preferred domain for new projects
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {SETTINGS_DOMAINS.map(({ value, icon: Icon }) => {
                const selected = draft.defaultDomain === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateDraft({ defaultDomain: value })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[12.5px] font-semibold transition-all whitespace-nowrap ${
                      selected
                        ? "border-brand-accent bg-brand-soft/80 text-brand-accent shadow-sm"
                        : "border-line bg-surface text-ink hover:border-brand-accent/40"
                    }`}
                  >
                    <Icon size={14} className="shrink-0" />
                    <span>{value}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Card 4: Brief Generation Preferences */}
          <section className="br-card rounded-2xl p-5">
            <div className="flex items-start gap-3 mb-5">
              <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand dark:text-brand-accent">
                <SlidersHorizontal size={21} strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="font-display text-[17.5px] font-bold text-ink">
                  Brief Generation Preferences
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Customize how detailed your briefs should be
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_0.9fr] gap-5 items-start">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13.5px] font-semibold text-ink">
                    Include original client quotes
                  </span>
                  <ToggleSwitch
                    checked={draft.includeClientQuotes}
                    onChange={(v) => updateDraft({ includeClientQuotes: v })}
                    label="Include original client quotes"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13.5px] font-semibold text-ink">
                    Include suggested deliverables
                  </span>
                  <ToggleSwitch
                    checked={draft.includeSuggestedDeliverables}
                    onChange={(v) =>
                      updateDraft({ includeSuggestedDeliverables: v })
                    }
                    label="Include suggested deliverables"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[13.5px] font-semibold text-ink">
                    Display clarification questions
                  </span>
                  <ToggleSwitch
                    checked={draft.displayClarificationQuestions}
                    onChange={(v) =>
                      updateDraft({ displayClarificationQuestions: v })
                    }
                    label="Display clarification questions"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="detail-level-select"
                  className="block text-[13px] font-semibold text-ink-secondary mb-2"
                >
                  Detail Level
                </label>
                <div className="relative">
                  <select
                    id="detail-level-select"
                    value={draft.detailLevel}
                    onChange={(e) =>
                      updateDraft({
                        detailLevel: e.target.value as DetailLevel,
                      })
                    }
                    className="br-input appearance-none w-full rounded-xl px-3.5 py-2.5 pr-9 text-[13.5px] font-semibold cursor-pointer"
                  >
                    <option value="Concise">Concise</option>
                    <option value="Balanced">Balanced</option>
                    <option value="Detailed">Detailed</option>
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Card 5: Data and Saved Briefs */}
          <section className="br-card rounded-2xl p-5">
            <div className="flex items-start gap-3 mb-5">
              <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand dark:text-brand-accent">
                <Database size={21} strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="font-display text-[17.5px] font-bold text-ink">
                  Data and Saved Briefs
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Manage your saved briefs and data ({displayedBriefsCount}{" "}
                  saved)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1.25fr_auto_1fr] gap-4 items-center">
              <div>
                <p className="text-[12.5px] font-medium text-ink-muted">
                  {storageStats
                    ? `Storage Used (${storageStats.storageEngine} Database)`
                    : "Storage Used (Local Browser)"}
                </p>
                <p className="mt-0.5 text-[15px] font-bold text-ink">
                  {formatStorageSize(displayedBytes)}{" "}
                  {!storageStats && (
                    <span className="font-normal text-ink-muted">/ 5.0 MB</span>
                  )}
                </p>
                <div className="mt-2.5 h-2 w-full rounded-full bg-brand-soft overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-accent transition-all"
                    style={{ width: `${storagePct}%` }}
                  />
                </div>
                {storageStats && (
                  <p className="mt-2 text-[11.5px] text-ink-muted">
                    {storageStats.briefsCount} briefs ·{" "}
                    {storageStats.customTemplatesCount} custom templates ·{" "}
                    {storageStats.builtInTemplatesCount} built-in
                  </p>
                )}
              </div>

              <div className="hidden sm:block h-12 w-px bg-line" />

              <button
                type="button"
                onClick={() => setClearModalOpen(true)}
                className="flex items-start gap-3 rounded-xl p-2 text-left hover:bg-rose-50/70 dark:hover:bg-rose-950/35 transition-colors group"
              >
                <span className="mt-0.5 text-brand dark:text-brand-accent group-hover:text-rose-600 transition-colors">
                  <Trash2 size={21} />
                </span>
                <span>
                  <span className="block text-[14px] font-bold text-brand-accent group-hover:text-rose-600 transition-colors">
                    Clear History
                  </span>
                  <span className="block text-[12px] text-ink-muted">
                    Remove all saved briefs and data
                  </span>
                </span>
              </button>
            </div>
          </section>

          {/* Card 6: Account Settings */}
          <section className="br-card rounded-2xl p-5">
            <div className="flex items-start gap-3 mb-4">
              <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-brand dark:text-brand-accent">
                <Shield size={21} strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="font-display text-[17.5px] font-bold text-ink">
                  Account Settings
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Manage your account preferences
                </p>
              </div>
            </div>

            <div className="divide-y divide-line">
              <button
                type="button"
                onClick={() => setInfoModal("privacy")}
                className="w-full flex items-center justify-between py-3 text-left group hover:text-brand-accent transition-colors"
              >
                <span className="flex items-center gap-3 text-[14.5px] font-semibold text-ink group-hover:text-brand-accent">
                  <Lock size={17} className="text-ink-secondary" />
                  <span>Privacy Information</span>
                </span>
                <ChevronRight size={17} className="text-ink-muted" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setInfoModal("app");
                  void refreshAppInfo();
                }}
                className="w-full flex items-center justify-between py-3 text-left group hover:text-brand-accent transition-colors"
              >
                <span className="flex items-center gap-3 text-[14.5px] font-semibold text-ink group-hover:text-brand-accent">
                  <Info size={17} className="text-ink-secondary" />
                  <span>Application Information</span>
                </span>
                <ChevronRight size={17} className="text-ink-muted" />
              </button>
            </div>
          </section>
        </div>

        {/* Save Changes Row */}
        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
          {isDirty && (
            <span className="text-[13px] font-medium text-amber-700 dark:text-amber-300 text-center sm:text-right">
              You have unsaved changes.
            </span>
          )}
          <button
            type="button"
            disabled={isSaving || isResetting}
            onClick={() => void handleResetAll()}
            className="br-btn-outline inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14.5px] font-semibold disabled:opacity-65 disabled:cursor-not-allowed"
          >
            <RotateCcw size={16} strokeWidth={2.2} />
            <span>{isResetting ? "Resetting..." : "Reset Defaults"}</span>
          </button>
          <button
            type="button"
            disabled={isSaving || isResetting}
            onClick={() => void handleSaveAll()}
            className="br-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-[15px] font-bold disabled:opacity-65 disabled:cursor-not-allowed"
          >
            <Check size={18} strokeWidth={2.5} />
            <span>{isSaving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        title="Edit Profile Information"
        subtitle="Saved to your local BriefReady backend once you click Save Changes."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditProfileOpen(false)}
              className="br-btn-outline rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyProfile}
              className="br-btn-primary rounded-xl px-5 py-2 text-sm font-bold"
            >
              Apply Profile
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter your name"
              className="br-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value.replace(/\s+/g, "").toLowerCase());
                if (emailError) setEmailError("");
              }}
              placeholder="name@example.com"
              className={`br-input w-full rounded-xl px-3.5 py-2.5 text-sm ${
                emailError ? "border-rose-500 focus:border-rose-500" : ""
              }`}
            />
            {emailError && (
              <p className="mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {emailError}
              </p>
            )}
          </div>
        </div>
      </Modal>

      {/* Clear History Confirm Modal */}
      <Modal
        open={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title="Clear All Saved Briefs?"
        subtitle="This removes all briefs currently stored in your browser."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setClearModalOpen(false)}
              className="br-btn-outline rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmClearHistory()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-sm font-bold transition-colors"
            >
              <Trash2 size={14} />
              Clear History
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary">
          You currently have{" "}
          <strong className="text-ink">{displayedBriefsCount}</strong> saved{" "}
          {displayedBriefsCount === 1 ? "brief" : "briefs"}. Clearing history
          will permanently delete them from{" "}
          {storageStats ? "the database and local browser storage" : "local storage"}.
          Your custom templates and settings will remain intact.
        </p>
      </Modal>

      {/* Privacy / App Info Modal */}
      <Modal
        open={infoModal !== null}
        onClose={() => setInfoModal(null)}
        title={
          infoModal === "privacy"
            ? "Privacy Information"
            : "Application Information"
        }
        maxWidthClass="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setInfoModal(null)}
            className="br-btn-primary rounded-xl px-5 py-2 text-sm font-bold"
          >
            Got it
          </button>
        }
      >
        {infoModal === "privacy" ? (
          <div className="space-y-3 text-sm text-ink-secondary leading-relaxed">
            <p>
              Saved briefs, custom templates, profile details, and preferences
              are stored locally in the FastAPI backend’s{" "}
              <strong className="text-ink">SQLite database</strong>{" "}
              (<code className="text-xs">briefready.db</code>). Browser{" "}
              <strong className="text-ink">localStorage</strong> and{" "}
              <strong className="text-ink">IndexedDB</strong> are maintained as
              an offline cache and fallback when the backend is unavailable.
            </p>
            <p>
              When you run AI analysis in the Workspace, your client message and
              selected domain are sent to the FastAPI backend and processed via
              the configured Gemini model (
              <code className="text-xs">
                {appInfo?.geminiModel ?? "gemini-3.5-flash-lite"}
              </code>
              ) with server-side source-quote verification.
            </p>
            <p>
              This workspace uses a zero-login, single-user architecture. Your
              Gemini API key remains strictly server-side in backend environment
              variables and is never exposed to the browser.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 text-sm text-ink-secondary">
            <div className="flex justify-between py-2 border-b border-line">
              <span className="font-medium">Application</span>
              <span className="font-bold text-ink">BriefReady Workspace</span>
            </div>
            <div className="flex justify-between py-2 border-b border-line">
              <span className="font-medium">Version</span>
              <span className="font-semibold text-ink">
                {appInfo ? `${appInfo.version} (Frontend · Backend)` : "1.0.0 (Frontend)"}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-line">
              <span className="font-medium">Storage</span>
              <span className="font-semibold text-ink">
                {appInfo
                  ? `${appInfo.storageEngine} + Local Cache`
                  : "localStorage (offline fallback)"}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-line">
              <span className="font-medium">AI Model</span>
              <span className="font-semibold text-ink">
                {appInfo?.geminiModel ?? "gemini-3.5-flash-lite"}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="font-medium">AI Backend</span>
              {appInfo ? (
                appInfo.geminiConfigured ? (
                  <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Connected · Gemini configured
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    Connected · Gemini key missing
                  </span>
                )
              ) : (
                <span className="rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  Offline (local fallback)
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
