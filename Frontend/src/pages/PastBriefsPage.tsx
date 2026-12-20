import {
  Calendar,
  ChevronDown,
  Clock,
  Copy,
  Eye,
  FolderClock,
  Globe,
  Laptop,
  Megaphone,
  Palette,
  Pencil,
  Play,
  Search,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { DecorativeShapes } from "../components/layout/DecorativeShapes";
import { TopHeaderActions } from "../components/layout/TopHeaderActions";
import { Modal } from "../components/ui/Modal";
import { BriefStatusBadge } from "../components/ui/StatusBadge";
import type {
  BriefStatus,
  PageRoute,
  ProjectBrief,
  ProjectDomain,
  UserProfile,
} from "../types/briefready";
import { formatDate, formatTime } from "../utils/storage";

interface PastBriefsPageProps {
  profile: UserProfile;
  briefs: ProjectBrief[];
  onNavigate: (route: PageRoute) => void;
  onOpenMobileMenu: () => void;
  onOpenBrief: (brief: ProjectBrief, mode: "view" | "edit") => void;
  onDuplicateBrief: (briefId: string) => void;
  onDeleteBrief: (briefId: string) => void;
}

type DateFilter = "all" | "7d" | "30d" | "older";
type StatusFilter = "All Statuses" | BriefStatus;

function getDomainIcon(domain: ProjectDomain) {
  switch (domain) {
    case "E-commerce Website":
      return { row: Laptop, inline: Globe };
    case "Website":
      return { row: Laptop, inline: Globe };
    case "Mobile App":
      return { row: Smartphone, inline: Smartphone };
    case "Branding":
    case "Branding & Design":
    case "UI/UX":
      return { row: Palette, inline: Palette };
    case "Marketing":
      return { row: Megaphone, inline: Megaphone };
    default:
      return { row: Laptop, inline: Globe };
  }
}

export function PastBriefsPage({
  profile,
  briefs,
  onNavigate,
  onOpenMobileMenu,
  onOpenBrief,
  onDuplicateBrief,
  onDeleteBrief,
}: PastBriefsPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All Statuses");
  const [pendingDelete, setPendingDelete] = useState<ProjectBrief | null>(null);

  const filteredBriefs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const now = Date.now();
    return briefs.filter((brief) => {
      const matchesSearch =
        !query ||
        brief.title.toLowerCase().includes(query) ||
        brief.subtitle.toLowerCase().includes(query) ||
        brief.domain.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All Statuses" || brief.status === statusFilter;

      let matchesDate = true;
      if (dateFilter !== "all") {
        const createdMs = new Date(brief.createdAt).getTime();
        const ageDays = (now - createdMs) / (1000 * 60 * 60 * 24);
        if (dateFilter === "7d") matchesDate = ageDays <= 7;
        else if (dateFilter === "30d") matchesDate = ageDays <= 30;
        else if (dateFilter === "older") matchesDate = ageDays > 30;
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [briefs, searchQuery, statusFilter, dateFilter]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    dateFilter !== "all" ||
    statusFilter !== "All Statuses";

  function clearFilters() {
    setSearchQuery("");
    setDateFilter("all");
    setStatusFilter("All Statuses");
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 sm:px-8 lg:px-12 pt-5 pb-14">
      <DecorativeShapes variant="past-briefs" />

      <div className="relative z-10 max-w-[1160px] mx-auto">
        <TopHeaderActions
          profile={profile}
          onNavigate={onNavigate}
          onOpenMobileMenu={onOpenMobileMenu}
          showNotifications
          showChevron
          briefsCount={briefs.length}
        />

        {/* Header */}
        <header className="pt-1 pb-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink">
              <Clock size={30} strokeWidth={2.2} />
            </span>
            <h1 className="font-display text-[34px] sm:text-[42px] font-extrabold leading-tight tracking-[-0.03em] text-ink">
              Past Briefs
            </h1>
          </div>
          <p className="mt-1.5 text-[15.5px] text-ink-secondary">
            Access and manage your previously analysed project briefs.
          </p>
        </header>

        {/* Search & Filter Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 mb-5">
          <div className="relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search briefs..."
              aria-label="Search past briefs"
              className="br-input w-full rounded-xl pl-11 pr-4 py-2.5 text-[14.5px]"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-none">
              <Calendar
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink"
              />
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as DateFilter)}
                aria-label="Filter briefs by date"
                className="br-input appearance-none w-full sm:w-[152px] rounded-xl pl-10 pr-9 py-2.5 text-[13.5px] font-semibold cursor-pointer"
              >
                <option value="all">All Dates</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="older">Older</option>
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
            </div>

            <div className="relative flex-1 sm:flex-none">
              <span
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                aria-label="Filter briefs by status"
                className="br-input appearance-none w-full sm:w-[162px] rounded-xl pl-9 pr-9 py-2.5 text-[13.5px] font-semibold cursor-pointer"
              >
                <option value="All Statuses">All Statuses</option>
                <option value="Ready">Ready</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Draft">Draft</option>
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="br-btn-outline inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold"
              >
                <X size={14} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Table Card */}
        {filteredBriefs.length > 0 && (
          <section className="br-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line text-[13px] font-bold text-ink">
                    <th className="py-3.5 pl-5 pr-3">Project Title</th>
                    <th className="py-3.5 px-3">Domain</th>
                    <th className="py-3.5 px-3">Created</th>
                    <th className="py-3.5 px-3">Last Updated</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/80">
                  {filteredBriefs.map((brief) => {
                    const { row: RowIcon, inline: InlineIcon } = getDomainIcon(
                      brief.domain
                    );
                    return (
                      <tr
                        key={brief.id}
                        className="group transition-colors hover:bg-brand-soft/25"
                      >
                        <td className="py-3.5 pl-5 pr-3">
                          <button
                            type="button"
                            onClick={() => onOpenBrief(brief, "edit")}
                            className="flex items-center gap-3.5 text-left"
                          >
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-accent">
                              <RowIcon size={19} strokeWidth={2} />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[14.5px] font-bold text-ink group-hover:text-brand-accent transition-colors">
                                {brief.title}
                              </span>
                              <span className="block text-[12.5px] text-ink-muted truncate max-w-[260px]">
                                {brief.subtitle}
                              </span>
                            </span>
                          </button>
                        </td>

                        <td className="py-3.5 px-3 text-[13.5px] font-medium text-ink">
                          <span className="inline-flex items-center gap-2 whitespace-nowrap">
                            <InlineIcon size={15} className="text-ink-secondary" />
                            <span>{brief.domain}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="text-[13.5px] font-semibold text-ink">
                            {formatDate(brief.createdAt)}
                          </div>
                          <div className="text-[12px] text-ink-muted">
                            {formatTime(brief.createdAt)}
                          </div>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="text-[13.5px] font-semibold text-ink">
                            {formatDate(brief.updatedAt)}
                          </div>
                          <div className="text-[12px] text-ink-muted">
                            {formatTime(brief.updatedAt)}
                          </div>
                        </td>

                        <td className="py-3.5 px-3">
                          <BriefStatusBadge status={brief.status} />
                        </td>

                        <td className="py-3.5 pl-3 pr-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenBrief(brief, "view")}
                              title="View brief"
                              aria-label={`View ${brief.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary hover:border-brand-accent/40 hover:bg-brand-soft hover:text-brand-accent transition-colors"
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenBrief(brief, "edit")}
                              title="Edit brief"
                              aria-label={`Edit ${brief.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary hover:border-brand-accent/40 hover:bg-brand-soft hover:text-brand-accent transition-colors"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateBrief(brief.id)}
                              title="Duplicate brief"
                              aria-label={`Duplicate ${brief.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary hover:border-brand-accent/40 hover:bg-brand-soft hover:text-brand-accent transition-colors"
                            >
                              <Copy size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(brief)}
                              title="Delete brief"
                              aria-label={`Delete ${brief.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Empty State (matches reference 03-past-briefs.png) */}
        <div
          className={`flex flex-col items-center justify-center text-center ${
            filteredBriefs.length === 0 ? "py-20" : "pt-14 pb-4"
          }`}
        >
          <div className="relative mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand-accent">
            <FolderClock size={34} strokeWidth={1.7} />
          </div>

          <h2 className="font-display text-[20px] font-extrabold text-ink">
            {briefs.length === 0
              ? "No briefs found"
              : filteredBriefs.length === 0
              ? "No matching briefs found"
              : "Start a new project brief"}
          </h2>

          <p className="mt-1.5 max-w-[460px] text-[14px] text-ink-muted">
            {briefs.length === 0
              ? "You haven’t saved any project briefs yet. Start analysing a client request to see your history here."
              : filteredBriefs.length === 0
              ? "Try adjusting your search query or filters to see your saved briefs."
              : "Paste a new client request in the Workspace to add another structured brief to your history."}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {filteredBriefs.length === 0 && hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="br-btn-outline inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold"
              >
                <X size={15} />
                Clear Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("workspace")}
              className="br-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[14px] font-bold"
            >
              <Play size={12} className="fill-current" />
              <span>Go to Workspace</span>
            </button>
          </div>
        </div>
      </div>

      {/* Delete confirmation modal */}
      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete Project Brief?"
        subtitle="This will permanently remove the brief from your browser storage."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingDelete(null)}
              className="br-btn-outline rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingDelete) {
                  onDeleteBrief(pendingDelete.id);
                  setPendingDelete(null);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-sm font-bold transition-colors"
            >
              <Trash2 size={14} />
              Delete Brief
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary">
          Are you sure you want to delete{" "}
          <strong className="text-ink">{pendingDelete?.title}</strong>? This
          action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
