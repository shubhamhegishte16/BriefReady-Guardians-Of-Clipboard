import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileText,
  HelpCircle,
  Info,
  ListChecks,
  MessageSquareText,
  Plus,
  Printer,
  Quote,
  Save,
  Scale,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DecorativeShapes } from "../components/layout/DecorativeShapes";
import { TopHeaderActions } from "../components/layout/TopHeaderActions";
import {
  BriefStatusBadge,
  RequirementBadge,
  ScopeStatusBadge,
} from "../components/ui/StatusBadge";
import type {
  AppSettings,
  BriefStatus,
  ClarificationQuestion,
  DeliverableItem,
  PageRoute,
  ProjectBrief,
  RequirementClassification,
  RequirementItem,
  ScopeLedgerItem,
  ScopeStatus,
} from "../types/briefready";
import {
  downloadBriefAsJson,
  formatBriefAsMarkdown,
  formatClarificationMessage,
  formatDate,
  formatTime,
  uid,
} from "../utils/storage";

interface BriefAnalysisPageProps {
  brief: ProjectBrief;
  settings: AppSettings;
  mode: "view" | "edit";
  backRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  onOpenMobileMenu: () => void;
  onSaveBrief: (brief: ProjectBrief) => void;
  onNotify: (text: string, tone?: "success" | "info" | "warning") => void;
}

const CLASSIFICATIONS: RequirementClassification[] = [
  "Confirmed",
  "Unclear",
  "Missing",
  "Unverified",
];

const SCOPE_STATUSES: ScopeStatus[] = [
  "In Scope",
  "Out of Scope",
  "Needs Confirmation",
];

export function BriefAnalysisPage({
  brief,
  settings,
  mode: initialMode,
  backRoute,
  onNavigate,
  onOpenMobileMenu,
  onSaveBrief,
  onNotify,
}: BriefAnalysisPageProps) {
  const [working, setWorking] = useState<ProjectBrief>(brief);
  const [isEditing, setIsEditing] = useState(initialMode === "edit");
  const [activeFilter, setActiveFilter] = useState<
    "All" | RequirementClassification
  >("All");
  const [highlightedReqId, setHighlightedReqId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  // Add-item forms
  const [newReqTitle, setNewReqTitle] = useState("");
  const [newReqDesc, setNewReqDesc] = useState("");
  const [newReqClass, setNewReqClass] =
    useState<RequirementClassification>("Confirmed");
  const [newReqQuote, setNewReqQuote] = useState("");

  const [newScopeItem, setNewScopeItem] = useState("");
  const [newScopeStatus, setNewScopeStatus] =
    useState<ScopeStatus>("In Scope");
  const [newScopeNotes, setNewScopeNotes] = useState("");

  const [newDelTitle, setNewDelTitle] = useState("");
  const [newDelDesc, setNewDelDesc] = useState("");

  const [newQuestion, setNewQuestion] = useState("");
  const [newQuestionReason, setNewQuestionReason] = useState("");

  useEffect(() => {
    setWorking(brief);
    setIsEditing(initialMode === "edit");
    setDirty(false);
  }, [brief, initialMode]);

  const counts = useMemo(() => {
    const map: Record<RequirementClassification, number> = {
      Confirmed: 0,
      Unclear: 0,
      Missing: 0,
      Unverified: 0,
    };
    working.requirements.forEach((r) => {
      map[r.classification] += 1;
    });
    return map;
  }, [working.requirements]);

  const filteredRequirements = useMemo(() => {
    if (activeFilter === "All") return working.requirements;
    return working.requirements.filter(
      (r) => r.classification === activeFilter
    );
  }, [working.requirements, activeFilter]);

  function updateWorking(patch: Partial<ProjectBrief>) {
    setWorking((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
    setDirty(true);
  }

  function handleSave() {
    const updated = { ...working, updatedAt: new Date().toISOString() };
    onSaveBrief(updated);
    setWorking(updated);
    setDirty(false);
  }

  async function handleCopyBrief() {
    try {
      const md = formatBriefAsMarkdown(working, settings);
      await navigator.clipboard.writeText(md);
      onNotify("Project brief copied as Markdown.");
    } catch {
      onNotify("Unable to access clipboard.", "warning");
    }
  }

  function handleExportJson() {
    downloadBriefAsJson(working);
    onNotify("Project brief exported as JSON.");
  }

  function handleExportPdf() {
    window.print();
  }

  async function handleCopyClarificationMessage() {
    try {
      const msg = formatClarificationMessage(working);
      await navigator.clipboard.writeText(msg);
      onNotify("Clarification questions copied for WhatsApp / Email.");
    } catch {
      onNotify("Unable to access clipboard.", "warning");
    }
  }

  async function handleCopySingleQuestion(questionText: string) {
    try {
      await navigator.clipboard.writeText(questionText);
      onNotify("Question copied.");
    } catch {
      onNotify("Unable to access clipboard.", "warning");
    }
  }

  function addRequirement() {
    if (!newReqTitle.trim()) return;
    const item: RequirementItem = {
      id: uid("req"),
      title: newReqTitle.trim(),
      description: newReqDesc.trim() || "No additional notes yet.",
      classification: newReqClass,
      evidenceQuote: newReqQuote.trim() || undefined,
    };
    updateWorking({ requirements: [...working.requirements, item] });
    setNewReqTitle("");
    setNewReqDesc("");
    setNewReqQuote("");
  }

  function updateRequirement(id: string, patch: Partial<RequirementItem>) {
    updateWorking({
      requirements: working.requirements.map((r) =>
        r.id === id ? { ...r, ...patch } : r
      ),
    });
  }

  function removeRequirement(id: string) {
    updateWorking({
      requirements: working.requirements.filter((r) => r.id !== id),
    });
  }

  function addScopeRow() {
    if (!newScopeItem.trim()) return;
    const item: ScopeLedgerItem = {
      id: uid("scope"),
      item: newScopeItem.trim(),
      status: newScopeStatus,
      notes: newScopeNotes.trim(),
    };
    updateWorking({ scopeLedger: [...working.scopeLedger, item] });
    setNewScopeItem("");
    setNewScopeNotes("");
  }

  function updateScopeRow(id: string, patch: Partial<ScopeLedgerItem>) {
    updateWorking({
      scopeLedger: working.scopeLedger.map((s) =>
        s.id === id ? { ...s, ...patch } : s
      ),
    });
  }

  function removeScopeRow(id: string) {
    updateWorking({
      scopeLedger: working.scopeLedger.filter((s) => s.id !== id),
    });
  }

  function addDeliverable() {
    if (!newDelTitle.trim()) return;
    const item: DeliverableItem = {
      id: uid("del"),
      title: newDelTitle.trim(),
      description: newDelDesc.trim(),
      completed: false,
    };
    updateWorking({ deliverables: [...working.deliverables, item] });
    setNewDelTitle("");
    setNewDelDesc("");
  }

  function toggleDeliverable(id: string) {
    updateWorking({
      deliverables: working.deliverables.map((d) =>
        d.id === id ? { ...d, completed: !d.completed } : d
      ),
    });
  }

  function removeDeliverable(id: string) {
    updateWorking({
      deliverables: working.deliverables.filter((d) => d.id !== id),
    });
  }

  function addQuestion() {
    if (!newQuestion.trim()) return;
    const item: ClarificationQuestion = {
      id: uid("q"),
      question: newQuestion.trim(),
      reason: newQuestionReason.trim(),
      answered: false,
    };
    updateWorking({
      clarificationQuestions: [...working.clarificationQuestions, item],
    });
    setNewQuestion("");
    setNewQuestionReason("");
  }

  function updateQuestion(id: string, patch: Partial<ClarificationQuestion>) {
    updateWorking({
      clarificationQuestions: working.clarificationQuestions.map((q) =>
        q.id === id ? { ...q, ...patch } : q
      ),
    });
  }

  function removeQuestion(id: string) {
    updateWorking({
      clarificationQuestions: working.clarificationQuestions.filter(
        (q) => q.id !== id
      ),
    });
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 sm:px-8 lg:px-12 pt-5 pb-14">
      <DecorativeShapes />

      <div className="relative z-10 max-w-[1180px] mx-auto">
        <TopHeaderActions
          profile={settings.profile}
          onNavigate={onNavigate}
          onOpenMobileMenu={onOpenMobileMenu}
        />

        {/* Back link & header bar */}
        <div className="br-no-print mb-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate(backRoute)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-accent hover:text-brand transition-colors"
          >
            <ArrowLeft size={16} />
            <span>
              Back to{" "}
              {backRoute === "past-briefs"
                ? "Past Briefs"
                : backRoute === "templates"
                ? "Templates"
                : "Workspace"}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className="br-btn-outline rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              {isEditing ? "Preview Mode" : "Edit Mode"}
            </button>
            <button
              type="button"
              onClick={handleCopyBrief}
              className="br-btn-outline inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Copy size={14} />
              <span>Copy Brief</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="br-btn-outline inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Download size={14} />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="br-btn-outline inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Printer size={14} />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="br-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <Save size={14} />
              <span>{dirty ? "Save Changes" : "Save Brief"}</span>
            </button>
          </div>
        </div>

        {/* Title & Metadata Card */}
        <header className="br-card rounded-2xl p-5 sm:p-6 mb-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <span className="inline-flex items-center rounded-full bg-brand-soft px-3 py-0.5 text-xs font-semibold text-brand-accent">
                  {working.domain}
                </span>
                {working.sourceLabel && (
                  <span className="inline-flex items-center rounded-full border border-line bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-ink-secondary">
                    {working.sourceLabel}
                  </span>
                )}
                <BriefStatusBadge status={working.status} />
              </div>

              {isEditing ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={working.title}
                    onChange={(e) => updateWorking({ title: e.target.value })}
                    aria-label="Project brief title"
                    className="br-input w-full rounded-xl px-3.5 py-2 font-display text-2xl font-extrabold"
                  />
                  <input
                    type="text"
                    value={working.subtitle}
                    onChange={(e) => updateWorking({ subtitle: e.target.value })}
                    aria-label="Project brief summary"
                    placeholder="Brief one-line summary..."
                    className="br-input w-full rounded-xl px-3.5 py-1.5 text-sm text-ink-secondary"
                  />
                </div>
              ) : (
                <>
                  <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] text-ink leading-tight">
                    {working.title}
                  </h1>
                  <p className="mt-1.5 text-[15px] text-ink-secondary">
                    {working.subtitle}
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-2 shrink-0">
              <select
                value={working.status}
                onChange={(e) =>
                  updateWorking({ status: e.target.value as BriefStatus })
                }
                aria-label="Brief status"
                className="br-input rounded-xl px-3 py-2 text-xs font-bold cursor-pointer"
              >
                <option value="Draft">Draft</option>
                <option value="In Progress">In Progress</option>
                <option value="Ready">Ready</option>
                <option value="Completed">Completed</option>
              </select>
              <span className="text-xs text-ink-muted">
                Updated {formatDate(working.updatedAt)} ·{" "}
                {formatTime(working.updatedAt)}
              </span>
            </div>
          </div>
        </header>

        {/* Honest Backend Notice for fresh drafts */}
        {working.isDraftFromBackendMissing && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3.5 text-sm text-amber-900 dark:text-amber-200">
            <Info size={18} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <p className="leading-relaxed">
              <strong>Local draft mode:</strong> Automated AI requirement
              extraction is not connected in this frontend build yet (FastAPI +
              Gemini backend pending). Your original client message is preserved
              below so you can organize requirements, Scope Ledger items,
              deliverables, and clarification questions manually and save them
              to Past Briefs.
            </p>
          </div>
        )}

        {/* Classification Summary Strip */}
        <section className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
          <button
            type="button"
            onClick={() => setActiveFilter("All")}
            className={`br-card rounded-2xl p-3.5 text-left transition-all ${
              activeFilter === "All"
                ? "ring-2 ring-brand-accent bg-brand-soft/45"
                : "hover:border-brand-accent/40"
            }`}
          >
            <span className="block text-xs font-semibold text-ink-muted">
              All Requirements
            </span>
            <span className="mt-1 block font-display text-2xl font-extrabold text-ink">
              {working.requirements.length}
            </span>
          </button>

          {CLASSIFICATIONS.map((cls) => {
            const colorClass =
              cls === "Confirmed"
                ? "text-emerald-600 dark:text-emerald-400"
                : cls === "Unclear"
                ? "text-amber-600 dark:text-amber-400"
                : cls === "Missing"
                ? "text-rose-600 dark:text-rose-400"
                : "text-brand-accent";
            return (
              <button
                key={cls}
                type="button"
                onClick={() =>
                  setActiveFilter((prev) => (prev === cls ? "All" : cls))
                }
                className={`br-card rounded-2xl p-3.5 text-left transition-all ${
                  activeFilter === cls
                    ? "ring-2 ring-brand-accent bg-brand-soft/45"
                    : "hover:border-brand-accent/40"
                }`}
              >
                <span className="block text-xs font-semibold text-ink-muted">
                  {cls}
                </span>
                <span
                  className={`mt-1 block font-display text-2xl font-extrabold ${colorClass}`}
                >
                  {counts[cls]}
                </span>
              </button>
            );
          })}
        </section>

        {/* Main 2-column analysis layout */}
        <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_0.95fr] gap-5">
          {/* LEFT: Requirements + Scope Ledger */}
          <div className="space-y-5">
            {/* Requirements Classification Card */}
            <section className="br-card rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <FileText size={20} className="text-brand-accent" />
                  <h2 className="font-display text-lg font-bold text-ink">
                    Requirements Classification
                  </h2>
                </div>
                {activeFilter !== "All" && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter("All")}
                    className="text-xs font-semibold text-brand-accent hover:underline"
                  >
                    Show all ({working.requirements.length})
                  </button>
                )}
              </div>

              {filteredRequirements.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-ink-muted">
                  No requirements in this view yet.
                  {isEditing
                    ? " Add one below using the form."
                    : " Switch to Edit Mode to add structured requirements."}
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredRequirements.map((req) => (
                    <div
                      key={req.id}
                      onClick={() => {
                        if (!isEditing && req.sourceSpan) {
                          setHighlightedReqId((prev) =>
                            prev === req.id ? null : req.id
                          );
                        }
                      }}
                      className={`rounded-xl border p-4 space-y-2 transition-colors ${
                        highlightedReqId === req.id
                          ? "border-brand-accent bg-brand-soft/30"
                          : "border-line bg-surface-muted/35"
                      } ${!isEditing && req.sourceSpan ? "cursor-pointer hover:border-brand-accent/45" : ""}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <input
                              type="text"
                              value={req.title}
                              onChange={(e) =>
                                updateRequirement(req.id, {
                                  title: e.target.value,
                                })
                              }
                              className="br-input w-full rounded-lg px-2.5 py-1.5 text-sm font-bold"
                            />
                          ) : (
                            <h3 className="text-[14.5px] font-bold text-ink">
                              {req.title}
                            </h3>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {isEditing ? (
                            <>
                              <select
                                value={req.classification}
                                onChange={(e) =>
                                  updateRequirement(req.id, {
                                    classification: e.target
                                      .value as RequirementClassification,
                                  })
                                }
                                className="br-input rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer"
                              >
                                {CLASSIFICATIONS.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => removeRequirement(req.id)}
                                className="text-ink-muted hover:text-rose-600 p-1"
                                aria-label="Remove requirement"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          ) : (
                            <RequirementBadge
                              classification={req.classification}
                            />
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <textarea
                          value={req.description}
                          onChange={(e) =>
                            updateRequirement(req.id, {
                              description: e.target.value,
                            })
                          }
                          rows={2}
                          className="br-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      ) : (
                        <p className="text-[13.5px] text-ink-secondary leading-relaxed">
                          {req.description}
                        </p>
                      )}

                      {settings.includeClientQuotes &&
                        (isEditing ? (
                          <input
                            type="text"
                            value={req.evidenceQuote ?? ""}
                            onChange={(e) =>
                              updateRequirement(req.id, {
                                evidenceQuote: e.target.value,
                              })
                            }
                            placeholder="Optional supporting client quote..."
                            className="br-input w-full rounded-lg px-2.5 py-1 text-xs italic"
                          />
                        ) : (
                          req.evidenceQuote && (
                            <div className="flex items-start gap-2 rounded-lg bg-brand-soft/45 px-3 py-2 text-xs text-ink-secondary">
                              <Quote
                                size={13}
                                className="mt-0.5 text-brand-accent shrink-0"
                              />
                              <span className="italic">
                                “{req.evidenceQuote}”
                              </span>
                            </div>
                          )
                        ))}

                      {req.explanation && (
                        <p className="text-[11.5px] leading-relaxed text-ink-muted">
                          {req.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isEditing && (
                <div className="mt-4 pt-4 border-t border-line space-y-2.5">
                  <p className="text-xs font-bold text-ink uppercase tracking-wide">
                    Add Requirement
                  </p>
                  <div className="grid sm:grid-cols-[1fr_140px] gap-2">
                    <input
                      type="text"
                      value={newReqTitle}
                      onChange={(e) => setNewReqTitle(e.target.value)}
                      placeholder="Requirement title"
                      className="br-input rounded-xl px-3 py-2 text-sm"
                    />
                    <select
                      value={newReqClass}
                      onChange={(e) =>
                        setNewReqClass(
                          e.target.value as RequirementClassification
                        )
                      }
                      className="br-input rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
                    >
                      {CLASSIFICATIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={newReqDesc}
                    onChange={(e) => setNewReqDesc(e.target.value)}
                    placeholder="Details or interpretation"
                    className="br-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                  {settings.includeClientQuotes && (
                    <input
                      type="text"
                      value={newReqQuote}
                      onChange={(e) => setNewReqQuote(e.target.value)}
                      placeholder="Exact client quote (optional evidence)"
                      className="br-input w-full rounded-xl px-3 py-2 text-sm"
                    />
                  )}
                  <button
                    type="button"
                    onClick={addRequirement}
                    className="br-btn-outline inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    <Plus size={14} />
                    Add Requirement
                  </button>
                </div>
              )}
            </section>

            {/* Scope Ledger Card */}
            <section className="br-card rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <Scale size={20} className="text-brand-accent" />
                <h2 className="font-display text-lg font-bold text-ink">
                  Scope Ledger
                </h2>
              </div>

              {working.scopeLedger.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-ink-muted">
                  No scope boundaries recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-line text-xs font-bold text-ink-muted uppercase tracking-wide">
                        <th className="py-2 pr-3">Item</th>
                        <th className="py-2 px-3">Boundary</th>
                        <th className="py-2 pl-3">Notes</th>
                        {isEditing && <th className="py-2 w-8" />}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/80">
                      {working.scopeLedger.map((row) => (
                        <tr key={row.id}>
                          <td className="py-3 pr-3 font-semibold text-ink">
                            {isEditing ? (
                              <input
                                type="text"
                                value={row.item}
                                onChange={(e) =>
                                  updateScopeRow(row.id, {
                                    item: e.target.value,
                                  })
                                }
                                className="br-input w-full rounded-lg px-2 py-1 text-xs"
                              />
                            ) : (
                              row.item
                            )}
                          </td>
                          <td className="py-3 px-3">
                            {isEditing ? (
                              <select
                                value={row.status}
                                onChange={(e) =>
                                  updateScopeRow(row.id, {
                                    status: e.target.value as ScopeStatus,
                                  })
                                }
                                className="br-input rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer"
                              >
                                {SCOPE_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <ScopeStatusBadge status={row.status} />
                            )}
                          </td>
                          <td className="py-3 pl-3 text-ink-secondary text-xs">
                            {isEditing ? (
                              <input
                                type="text"
                                value={row.notes}
                                onChange={(e) =>
                                  updateScopeRow(row.id, {
                                    notes: e.target.value,
                                  })
                                }
                                className="br-input w-full rounded-lg px-2 py-1 text-xs"
                              />
                            ) : (
                              row.notes || "—"
                            )}
                          </td>
                          {isEditing && (
                            <td className="py-3 pl-2 text-right">
                              <button
                                type="button"
                                onClick={() => removeScopeRow(row.id)}
                                className="text-ink-muted hover:text-rose-600"
                                aria-label="Remove scope item"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {isEditing && (
                <div className="mt-4 pt-4 border-t border-line grid sm:grid-cols-[1.3fr_160px_1fr_auto] gap-2">
                  <input
                    type="text"
                    value={newScopeItem}
                    onChange={(e) => setNewScopeItem(e.target.value)}
                    placeholder="Scope item"
                    className="br-input rounded-xl px-3 py-2 text-xs"
                  />
                  <select
                    value={newScopeStatus}
                    onChange={(e) =>
                      setNewScopeStatus(e.target.value as ScopeStatus)
                    }
                    className="br-input rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer"
                  >
                    {SCOPE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newScopeNotes}
                    onChange={(e) => setNewScopeNotes(e.target.value)}
                    placeholder="Notes"
                    className="br-input rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addScopeRow}
                    className="br-btn-outline inline-flex items-center justify-center rounded-xl px-3 py-2 text-xs font-bold"
                    aria-label="Add scope item"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT: Client Evidence + Deliverables + Clarification Questions */}
          <div className="space-y-5">
            {/* Client Evidence */}
            <section className="br-card rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <Quote size={19} className="text-brand-accent" />
                <h2 className="font-display text-lg font-bold text-ink">
                  Original Client Evidence
                </h2>
              </div>
              {isEditing ? (
                <textarea
                  value={working.clientMessage}
                  onChange={(e) =>
                    updateWorking({ clientMessage: e.target.value })
                  }
                  rows={5}
                  className="br-input w-full rounded-xl p-3.5 text-sm leading-relaxed"
                />
              ) : (
                <p className="rounded-xl border border-line bg-surface-muted/45 p-4 text-[13.5px] leading-relaxed text-ink-secondary whitespace-pre-wrap">
                  {(() => {
                    const msg = working.clientMessage;
                    if (!msg) return "No original message recorded.";
                    const activeReq = working.requirements.find(
                      (r) => r.id === highlightedReqId
                    );
                    const span = activeReq?.sourceSpan;
                    if (
                      !span ||
                      span.start < 0 ||
                      span.end > msg.length ||
                      span.start >= span.end
                    ) {
                      return msg;
                    }
                    return (
                      <>
                        {msg.slice(0, span.start)}
                        <mark className="rounded bg-amber-200/85 dark:bg-amber-500/35 px-0.5 text-ink font-semibold">
                          {msg.slice(span.start, span.end)}
                        </mark>
                        {msg.slice(span.end)}
                      </>
                    );
                  })()}
                </p>
              )}
            </section>

            {/* Deliverables */}
            {settings.includeSuggestedDeliverables && (
              <section className="br-card rounded-2xl p-5 sm:p-6">
                <div className="flex items-center gap-2.5 mb-4">
                  <ListChecks size={20} className="text-brand-accent" />
                  <h2 className="font-display text-lg font-bold text-ink">
                    Deliverables
                  </h2>
                </div>

                {working.deliverables.length === 0 ? (
                  <p className="text-sm text-ink-muted py-2">
                    No deliverables added yet.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {working.deliverables.map((del) => (
                      <li
                        key={del.id}
                        className="flex items-start gap-3 rounded-xl border border-line bg-surface-muted/35 p-3"
                      >
                        <button
                          type="button"
                          onClick={() => toggleDeliverable(del.id)}
                          aria-label={`Mark ${del.title} ${
                            del.completed ? "incomplete" : "complete"
                          }`}
                          className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            del.completed
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-line-strong bg-surface"
                          }`}
                        >
                          {del.completed && <Check size={13} strokeWidth={3} />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p
                              className={`text-[13.5px] font-bold ${
                                del.completed
                                  ? "line-through text-ink-muted"
                                  : "text-ink"
                              }`}
                            >
                              {del.title}
                            </p>
                            {del.priority && (
                              <span className="inline-flex items-center rounded-md bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand-accent">
                                {del.priority}
                              </span>
                            )}
                            {del.sourceType && (
                              <span
                                className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                                  del.sourceType === "Requested"
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : "border-line bg-surface text-ink-muted"
                                }`}
                              >
                                {del.sourceType}
                              </span>
                            )}
                          </div>
                          {del.description && (
                            <p className="text-xs text-ink-muted mt-0.5">
                              {del.description}
                            </p>
                          )}
                        </div>
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => removeDeliverable(del.id)}
                            className="text-ink-muted hover:text-rose-600"
                            aria-label="Remove deliverable"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {isEditing && (
                  <div className="mt-4 pt-3.5 border-t border-line space-y-2">
                    <input
                      type="text"
                      value={newDelTitle}
                      onChange={(e) => setNewDelTitle(e.target.value)}
                      placeholder="New deliverable title"
                      className="br-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newDelDesc}
                        onChange={(e) => setNewDelDesc(e.target.value)}
                        placeholder="Short description (optional)"
                        className="br-input flex-1 rounded-xl px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={addDeliverable}
                        className="br-btn-outline rounded-xl px-3 py-2 text-xs font-bold"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Clarification Questions */}
            {settings.displayClarificationQuestions && (
              <section className="br-card rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5">
                    <HelpCircle size={20} className="text-brand-accent" />
                    <h2 className="font-display text-lg font-bold text-ink">
                      Clarification Questions
                    </h2>
                  </div>
                  {working.clarificationQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyClarificationMessage}
                      className="br-no-print br-btn-outline inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold"
                    >
                      <MessageSquareText size={13} />
                      <span>Copy WhatsApp / Email</span>
                    </button>
                  )}
                </div>

                {working.clarificationQuestions.length === 0 ? (
                  <p className="text-sm text-ink-muted py-2">
                    No clarification questions yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {working.clarificationQuestions.map((q) => (
                      <div
                        key={q.id}
                        className="rounded-xl border border-line bg-surface-muted/35 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13.5px] font-bold text-ink leading-snug">
                            {q.question}
                          </p>
                          <div className="br-no-print flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopySingleQuestion(q.question)}
                              className="text-ink-muted hover:text-brand-accent"
                              aria-label="Copy question"
                              title="Copy question"
                            >
                              <Copy size={13} />
                            </button>
                            {isEditing && (
                              <button
                                type="button"
                                onClick={() => removeQuestion(q.id)}
                                className="text-ink-muted hover:text-rose-600"
                                aria-label="Remove question"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                        {q.reason && (
                          <p className="text-xs text-ink-muted">
                            Why it matters: {q.reason}
                          </p>
                        )}
                        <input
                          type="text"
                          value={q.answer ?? ""}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              answer: e.target.value,
                              answered: Boolean(e.target.value.trim()),
                            })
                          }
                          placeholder="Record client's answer here..."
                          className="br-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {isEditing && (
                  <div className="mt-4 pt-3.5 border-t border-line space-y-2">
                    <input
                      type="text"
                      value={newQuestion}
                      onChange={(e) => setNewQuestion(e.target.value)}
                      placeholder="Question to ask client..."
                      className="br-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newQuestionReason}
                        onChange={(e) => setNewQuestionReason(e.target.value)}
                        placeholder="Why it matters (optional)"
                        className="br-input flex-1 rounded-xl px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={addQuestion}
                        className="br-btn-outline rounded-xl px-3 py-2 text-xs font-bold"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
