import {
  BarChart3,
  Box,
  Briefcase,
  Check,
  ChevronDown,
  Code2,
  Dumbbell,
  Eye,
  Globe,
  LayoutGrid,
  Megaphone,
  PenTool,
  Pencil,
  Play,
  Plus,
  Search,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DecorativeShapes } from "../components/layout/DecorativeShapes";
import { TopHeaderActions } from "../components/layout/TopHeaderActions";
import { Modal } from "../components/ui/Modal";
import { TEMPLATE_CATEGORIES } from "../data/seedData";
import { fetchTemplatesFromBackend } from "../services/api";
import type {
  BriefTemplate,
  PageRoute,
  ProjectDomain,
  TemplateCategory,
  UserProfile,
} from "../types/briefready";
import { dedupeTemplatesById, uid } from "../utils/storage";

interface TemplatesPageProps {
  profile: UserProfile;
  templates: BriefTemplate[];
  onNavigate: (route: PageRoute) => void;
  onOpenMobileMenu: () => void;
  onUseTemplate: (template: BriefTemplate) => void;
  onCreateTemplate: (template: BriefTemplate) => Promise<void> | void;
  onUpdateTemplate: (template: BriefTemplate) => Promise<boolean> | boolean;
  onDeleteTemplate: (templateId: string) => Promise<boolean> | boolean;
}

function getCategoryIcon(category: TemplateCategory) {
  switch (category) {
    case "All Templates":
      return LayoutGrid;
    case "Web Development":
      return Globe;
    case "Mobile Applications":
      return Smartphone;
    case "Branding & Design":
      return PenTool;
    case "Marketing":
      return Megaphone;
    case "General Projects":
      return Box;
  }
}

function getTemplateCardIcon(iconKey: BriefTemplate["iconKey"]) {
  switch (iconKey) {
    case "cart":
      return ShoppingCart;
    case "briefcase":
      return Briefcase;
    case "dumbbell":
      return Dumbbell;
    case "nib":
      return PenTool;
    case "chart":
      return BarChart3;
    case "code":
      return Code2;
    default:
      return Sparkles;
  }
}

function mapCategoryToDomain(
  category: Exclude<TemplateCategory, "All Templates">
): ProjectDomain {
  switch (category) {
    case "Web Development":
      return "Website";
    case "Mobile Applications":
      return "Mobile App";
    case "Branding & Design":
      return "Branding & Design";
    case "Marketing":
      return "Marketing";
    case "General Projects":
      return "General Software";
  }
}

export function TemplatesPage({
  profile,
  templates,
  onNavigate,
  onOpenMobileMenu,
  onUseTemplate,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
}: TemplatesPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] =
    useState<TemplateCategory>("All Templates");
  const [previewTemplate, setPreviewTemplate] = useState<BriefTemplate | null>(
    null
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<BriefTemplate | null>(
    null
  );
  const [pendingDeleteTemplate, setPendingDeleteTemplate] =
    useState<BriefTemplate | null>(null);
  const [isDeletingTemplate, setIsDeletingTemplate] = useState(false);

  // Custom template form state
  const [customTitle, setCustomTitle] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customCategory, setCustomCategory] =
    useState<Exclude<TemplateCategory, "All Templates">>("Web Development");
  const [customSections, setCustomSections] = useState(
    "Project Goals\nCore Features\nDeliverables\nTimeline & Open Questions"
  );
  const [customSample, setCustomSample] = useState("");
  const [formError, setFormError] = useState("");
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [backendFilteredTemplates, setBackendFilteredTemplates] = useState<
    BriefTemplate[] | null
  >(null);

  const localFilteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return templates.filter((tpl) => {
      const matchesCategory =
        activeCategory === "All Templates" || tpl.category === activeCategory;
      const matchesSearch =
        !query ||
        tpl.title.toLowerCase().includes(query) ||
        tpl.description.toLowerCase().includes(query) ||
        tpl.category.toLowerCase().includes(query) ||
        tpl.domain.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [templates, searchQuery, activeCategory]);

  // Connect search and category filters to backend GET /api/templates (with instant local fallback)
  useEffect(() => {
    const hasFilter =
      Boolean(searchQuery.trim()) || activeCategory !== "All Templates";
    if (!hasFilter) {
      setBackendFilteredTemplates(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void fetchTemplatesFromBackend({
        q: searchQuery,
        category: activeCategory,
      })
        .then((remote) => {
          if (cancelled) return;
          setBackendFilteredTemplates(dedupeTemplatesById(remote));
        })
        .catch(() => {
          if (cancelled) return;
          setBackendFilteredTemplates(null);
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, activeCategory, templates]);

  const filteredTemplates = useMemo(() => {
    if (backendFilteredTemplates === null) {
      return localFilteredTemplates;
    }
    // Always reflect live local edits/deletes immediately while keeping backend ordering primary
    const liveMatchesById = new Map(
      localFilteredTemplates.map((tpl) => [tpl.id, tpl])
    );
    const syncedFromBackend = backendFilteredTemplates
      .filter((tpl) => liveMatchesById.has(tpl.id))
      .map((tpl) => liveMatchesById.get(tpl.id)!);
    return dedupeTemplatesById([
      ...syncedFromBackend,
      ...localFilteredTemplates,
    ]);
  }, [backendFilteredTemplates, localFilteredTemplates]);

  function openCreateModal() {
    setEditingTemplate(null);
    setCustomTitle("");
    setCustomDescription("");
    setCustomCategory("Web Development");
    setCustomSections(
      "Project Goals\nCore Features\nDeliverables\nTimeline & Open Questions"
    );
    setCustomSample("");
    setFormError("");
    setCreateOpen(true);
  }

  function openEditModal(template: BriefTemplate) {
    if (!template.isCustom) return;
    setEditingTemplate(template);
    setCustomTitle(template.title);
    setCustomDescription(template.description);
    setCustomCategory(template.category);
    setCustomSections(template.includedSections.join("\n"));
    setCustomSample(template.sampleRequest);
    setFormError("");
    setCreateOpen(true);
  }

  function closeTemplateModal() {
    if (isSavingTemplate) return;
    setCreateOpen(false);
    setEditingTemplate(null);
    setFormError("");
  }

  function clearFilters() {
    setSearchQuery("");
    setActiveCategory("All Templates");
    setBackendFilteredTemplates(null);
  }

  async function handleSaveCustomTemplate() {
    if (isSavingTemplate) return;
    if (!customTitle.trim() || !customDescription.trim()) {
      setFormError("Please provide both a template name and description.");
      return;
    }

    const sections = customSections
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const normalizedSections =
      sections.length > 0 ? sections : ["Overview", "Scope"];

    setIsSavingTemplate(true);
    try {
      if (editingTemplate) {
        const updatedTemplate: BriefTemplate = {
          ...editingTemplate,
          title: customTitle.trim(),
          description: customDescription.trim(),
          category: customCategory,
          domain:
            customCategory === editingTemplate.category
              ? editingTemplate.domain
              : mapCategoryToDomain(customCategory),
          isCustom: true,
          sampleRequest:
            customSample.trim() ||
            `Project brief based on the "${customTitle.trim()}" custom template.`,
          includedSections: normalizedSections,
        };

        const saved = await onUpdateTemplate(updatedTemplate);
        if (!saved) return;
      } else {
        const newTemplate: BriefTemplate = {
          id: uid("tpl-custom"),
          title: customTitle.trim(),
          description: customDescription.trim(),
          category: customCategory,
          domain: mapCategoryToDomain(customCategory),
          iconKey: "custom",
          isCustom: true,
          sampleRequest:
            customSample.trim() ||
            `Project brief based on the "${customTitle.trim()}" custom template.`,
          includedSections: normalizedSections,
          defaultRequirements: normalizedSections.map((sec) => ({
            title: sec,
            description: `Define details for ${sec.toLowerCase()}.`,
            classification: "Unclear",
          })),
          defaultScopeLedger: [
            {
              item: `Core scope for ${customTitle.trim()}`,
              status: "Needs Confirmation",
              notes: "Confirm with client before kickoff",
            },
          ],
          defaultDeliverables: [
            {
              title: `${customTitle.trim()} handoff package`,
              description: "Final agreed assets and documentation.",
              completed: false,
            },
          ],
          defaultQuestions: [
            {
              question:
                "What is the target deadline and primary goal for this project?",
              reason: "Clarifies schedule and success criteria.",
              answered: false,
            },
          ],
        };

        await onCreateTemplate(newTemplate);
      }

      setCustomTitle("");
      setCustomDescription("");
      setCustomSample("");
      setFormError("");
      setEditingTemplate(null);
      setCreateOpen(false);
    } finally {
      setIsSavingTemplate(false);
    }
  }

  async function handleConfirmDeleteTemplate() {
    if (!pendingDeleteTemplate || isDeletingTemplate) return;
    setIsDeletingTemplate(true);
    try {
      const deleted = await onDeleteTemplate(pendingDeleteTemplate.id);
      if (deleted) {
        if (previewTemplate?.id === pendingDeleteTemplate.id) {
          setPreviewTemplate(null);
        }
        setPendingDeleteTemplate(null);
      }
    } finally {
      setIsDeletingTemplate(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 sm:px-7 lg:px-9 pt-4 pb-10">
      <DecorativeShapes />

      <div className="relative z-10 max-w-[1220px] mx-auto">
        <TopHeaderActions
          profile={profile}
          onNavigate={onNavigate}
          onOpenMobileMenu={onOpenMobileMenu}
        />

        {/* Header Row */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pt-1 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand-accent mb-3.5">
              <span className="h-2 w-2 rounded-full bg-amber-300" />
              <span>AI-Powered Project Brief Generator</span>
            </div>

            <h1 className="font-display text-[36px] sm:text-[46px] font-extrabold leading-[1.08] tracking-[-0.03em] text-ink">
              Templates
            </h1>
            <p className="mt-2 text-[15.5px] sm:text-[16.5px] text-ink-secondary">
              Start faster with reusable project brief structures designed for
              different types of projects.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="br-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14.5px] font-bold shrink-0 md:mb-1"
          >
            <Plus size={18} strokeWidth={2.4} />
            <span>Create Custom Template</span>
          </button>
        </header>

        {/* Search & Filters Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 mb-4">
          <div className="relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates by name or keyword..."
              className="br-input w-full rounded-xl pl-11 pr-4 py-2.5 text-[14.5px]"
              aria-label="Search templates"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 md:flex-none">
              <LayoutGrid
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink"
              />
              <select
                value={activeCategory}
                onChange={(e) =>
                  setActiveCategory(e.target.value as TemplateCategory)
                }
                aria-label="Filter templates by category"
                className="br-input appearance-none w-full md:w-[178px] rounded-xl pl-9 pr-9 py-2.5 text-[13.5px] font-semibold cursor-pointer"
              >
                {TEMPLATE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "All Templates" ? "All Categories" : cat}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="br-btn-outline inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-semibold whitespace-nowrap"
            >
              <X size={15} />
              <span>Clear Filters</span>
            </button>
          </div>
        </div>

        {/* Category Pills Row */}
        <div
          className="flex flex-wrap items-center gap-2.5 mb-7"
          role="tablist"
          aria-label="Template categories"
        >
          {TEMPLATE_CATEGORIES.map((category) => {
            const Icon = getCategoryIcon(category);
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition-all border ${
                  active
                    ? "bg-brand text-white border-brand shadow-button"
                    : "bg-surface text-ink border-line hover:border-brand-accent/40 hover:bg-brand-soft/40"
                }`}
              >
                <Icon
                  size={15}
                  className={active ? "text-white" : "text-ink-secondary"}
                />
                <span>{category}</span>
              </button>
            );
          })}
        </div>

        {/* Template Cards Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="br-card rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-bold text-ink">
              No matching templates found
            </p>
            <p className="mt-1.5 text-sm text-ink-muted">
              Try clearing your search or selecting a different category.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="br-btn-outline mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
            >
              <X size={15} />
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredTemplates.map((template) => {
              const Icon = getTemplateCardIcon(template.iconKey);
              const TagIcon = getCategoryIcon(template.category);

              return (
                <article
                  key={template.id}
                  className="br-card rounded-2xl p-5 flex flex-col justify-between transition-shadow hover:shadow-elevated"
                >
                  <div className="flex items-start gap-4">
                    <div className="inline-flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-accent">
                      <Icon size={26} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-[17px] font-bold leading-snug text-ink">
                          {template.title}
                        </h2>
                        {template.isCustom && (
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="rounded-full bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 dark:text-amber-300">
                              Custom
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditModal(template)}
                              title="Edit custom template"
                              aria-label={`Edit ${template.title}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary hover:border-brand-accent/40 hover:bg-brand-soft hover:text-brand-accent transition-colors"
                            >
                              <Pencil size={12.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteTemplate(template)}
                              title="Delete custom template"
                              aria-label={`Delete ${template.title}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 transition-colors"
                            >
                              <Trash2 size={12.5} />
                            </button>
                          </div>
                        )}
                      </div>
                      <p className="mt-1.5 text-[13.5px] leading-[1.48] text-ink-muted">
                        {template.description}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="mt-5 pt-3.5 border-t border-line/70 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-1 text-[10.5px] font-semibold text-brand-accent whitespace-nowrap shrink-0">
                      <TagIcon size={11} className="shrink-0" />
                      <span>{template.category}</span>
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewTemplate(template)}
                        className="br-btn-outline inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11.5px] font-semibold whitespace-nowrap"
                      >
                        <Eye size={12} />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUseTemplate(template)}
                        className="br-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold whitespace-nowrap"
                      >
                        <Play size={10} className="fill-current" />
                        <span>Use Template</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview Template Modal */}
      <Modal
        open={Boolean(previewTemplate)}
        onClose={() => setPreviewTemplate(null)}
        title={previewTemplate?.title ?? ""}
        subtitle={previewTemplate?.description}
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPreviewTemplate(null)}
              className="br-btn-outline rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Close
            </button>
            {previewTemplate && (
              <button
                type="button"
                onClick={() => {
                  onUseTemplate(previewTemplate);
                  setPreviewTemplate(null);
                }}
                className="br-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold"
              >
                <Play size={13} className="fill-current" />
                Use Template
              </button>
            )}
          </>
        }
      >
        {previewTemplate && (
          <div className="space-y-5 text-sm">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-accent">
                {previewTemplate.category}
              </span>
            </div>

            <div>
              <h3 className="font-bold text-ink mb-2">Included Brief Sections</h3>
              <ul className="grid sm:grid-cols-2 gap-2">
                {previewTemplate.includedSections.map((section) => (
                  <li
                    key={section}
                    className="flex items-center gap-2 rounded-xl bg-surface-muted/70 px-3 py-2 text-ink-secondary"
                  >
                    <Check size={14} className="text-emerald-600 shrink-0" />
                    <span>{section}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-ink mb-2">
                Starter Client Request Snippet
              </h3>
              <p className="rounded-xl border border-line bg-surface-muted/50 p-3.5 text-ink-secondary leading-relaxed italic">
                “{previewTemplate.sampleRequest}”
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <h3 className="font-bold text-ink mb-2">
                  Suggested Deliverables ({previewTemplate.defaultDeliverables.length})
                </h3>
                <ul className="space-y-1.5 text-ink-secondary">
                  {previewTemplate.defaultDeliverables.map((d) => (
                    <li key={d.title} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-accent shrink-0" />
                      <span>{d.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-bold text-ink mb-2">
                  Clarification Questions ({previewTemplate.defaultQuestions.length})
                </h3>
                <ul className="space-y-1.5 text-ink-secondary">
                  {previewTemplate.defaultQuestions.map((q) => (
                    <li key={q.question} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                      <span>{q.question}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Custom Template Modal */}
      <Modal
        open={createOpen}
        onClose={closeTemplateModal}
        title={
          editingTemplate ? "Edit Custom Template" : "Create Custom Template"
        }
        subtitle={
          editingTemplate
            ? "Update this custom template. Changes sync with your BriefReady backend."
            : "Save a reusable project brief structure synced with your BriefReady backend."
        }
        footer={
          <>
            <button
              type="button"
              disabled={isSavingTemplate}
              onClick={closeTemplateModal}
              className="br-btn-outline rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-65"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSavingTemplate}
              onClick={() => void handleSaveCustomTemplate()}
              className="br-btn-primary rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-65 disabled:cursor-not-allowed"
            >
              {isSavingTemplate
                ? "Saving..."
                : editingTemplate
                ? "Save Changes"
                : "Save Template"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <p className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-sm font-medium text-rose-700 dark:text-rose-300">
              {formError}
            </p>
          )}
          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Template Name
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. SaaS Landing Page Brief"
              className="br-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Category
            </label>
            <select
              value={customCategory}
              onChange={(e) =>
                setCustomCategory(
                  e.target.value as Exclude<TemplateCategory, "All Templates">
                )
              }
              className="br-input w-full rounded-xl px-3.5 py-2.5 text-sm cursor-pointer"
            >
              {TEMPLATE_CATEGORIES.filter((c) => c !== "All Templates").map(
                (cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Short Description
            </label>
            <input
              type="text"
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              placeholder="e.g. Conversion-focused page, messaging, and analytics setup."
              className="br-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Included Sections (one per line)
            </label>
            <textarea
              value={customSections}
              onChange={(e) => setCustomSections(e.target.value)}
              rows={4}
              className="br-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-ink mb-1.5">
              Starter Request Text (optional)
            </label>
            <textarea
              value={customSample}
              onChange={(e) => setCustomSample(e.target.value)}
              rows={2}
              placeholder="Optional sample client prompt pre-filled when using this template..."
              className="br-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      </Modal>
      {/* Delete Custom Template Confirmation Modal */}
      <Modal
        open={Boolean(pendingDeleteTemplate)}
        onClose={() => {
          if (!isDeletingTemplate) setPendingDeleteTemplate(null);
        }}
        title="Delete Custom Template?"
        subtitle="This will permanently remove the custom template from the database and local storage."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              disabled={isDeletingTemplate}
              onClick={() => setPendingDeleteTemplate(null)}
              className="br-btn-outline rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-65"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeletingTemplate}
              onClick={() => void handleConfirmDeleteTemplate()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-sm font-bold transition-colors disabled:opacity-65 disabled:cursor-not-allowed"
            >
              <Trash2 size={14} />
              <span>{isDeletingTemplate ? "Deleting..." : "Delete Template"}</span>
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary">
          Are you sure you want to delete{" "}
          <strong className="text-ink">{pendingDeleteTemplate?.title}</strong>?
          Built-in templates and saved briefs will not be affected.
        </p>
      </Modal>
    </div>
  );
}
