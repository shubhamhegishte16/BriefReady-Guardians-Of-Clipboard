import {
  Activity,
  AlertCircle,
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Headphones,
  HelpCircle,
  Info,
  Mail,
  MessageSquare,
  PenLine,
  Rocket,
  Save,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useMemo, useState } from "react";
import { DecorativeShapes } from "../components/layout/DecorativeShapes";
import { TopHeaderActions } from "../components/layout/TopHeaderActions";
import { Modal } from "../components/ui/Modal";
import { FAQ_ITEMS, HELP_TOPICS } from "../data/seedData";
import type { HelpTopic, PageRoute, UserProfile } from "../types/briefready";

interface HelpPageProps {
  profile: UserProfile;
  onNavigate: (route: PageRoute) => void;
  onOpenMobileMenu: () => void;
  onNotify: (text: string, tone?: "success" | "info" | "warning") => void;
}

const GETTING_STARTED_STEPS = [
  { num: 1, label: "Paste a client’s project request" },
  { num: 2, label: "Analyse the request" },
  { num: 3, label: "Review extracted requirements" },
  { num: 4, label: "Resolve uncertainties" },
  { num: 5, label: "Finalize and save the project brief" },
];

function getTopicIcon(iconKey: HelpTopic["iconKey"]) {
  switch (iconKey) {
    case "activity":
      return Activity;
    case "confirmed":
      return CheckCircle2;
    case "unclear":
      return AlertCircle;
    case "missing":
      return Info;
    case "unverified":
      return ShieldCheck;
    case "ledger":
      return PenLine;
    case "deliverables":
      return Box;
    case "questions":
      return MessageSquare;
    case "save":
      return Save;
  }
}

export function HelpPage({
  profile,
  onNavigate,
  onOpenMobileMenu,
  onNotify,
}: HelpPageProps) {
  const [searchInput, setSearchInput] = useState("");
  const [activeFaqId, setActiveFaqId] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<HelpTopic | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [supportModal, setSupportModal] = useState<
    "contact" | "feedback" | "center" | null
  >(null);
  const [feedbackText, setFeedbackText] = useState("");

  const query = searchInput.trim().toLowerCase();

  const filteredTopics = useMemo(() => {
    if (!query) return HELP_TOPICS;
    return HELP_TOPICS.filter(
      (t) =>
        t.title.toLowerCase().includes(query) ||
        t.summary.toLowerCase().includes(query) ||
        t.steps.some((s) => s.toLowerCase().includes(query))
    );
  }, [query]);

  const filteredFaqs = useMemo(() => {
    if (!query) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (f) =>
        f.question.toLowerCase().includes(query) ||
        f.answer.toLowerCase().includes(query)
    );
  }, [query]);

  async function handleCopyFeedback() {
    if (!feedbackText.trim()) return;
    try {
      await navigator.clipboard.writeText(feedbackText.trim());
      onNotify("Feedback copied to clipboard. Share it with your team!", "info");
    } catch {
      onNotify("Could not access clipboard automatically.", "warning");
    }
    setSupportModal(null);
    setFeedbackText("");
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 sm:px-8 lg:px-10 pt-4 pb-8">
      <DecorativeShapes />

      <div className="relative z-10 max-w-[1160px] mx-auto">
        <TopHeaderActions
          profile={profile}
          onNavigate={onNavigate}
          onOpenMobileMenu={onOpenMobileMenu}
        />

        {/* Header */}
        <header className="pt-0 pb-3.5">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-accent mb-2">
            <HelpCircle size={13} className="fill-brand-accent text-white" />
            <span>Help & Support</span>
          </div>

          <h1 className="font-display text-[32px] sm:text-[40px] font-extrabold leading-[1.06] tracking-[-0.03em] text-ink">
            Help <span className="text-brand-accent">&</span> Support
          </h1>
          <p className="mt-1 text-[15px] text-ink-secondary">
            Find answers and learn how to get the most out of BriefReady.
          </p>
        </header>

        {/* Search Bar */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="br-card rounded-2xl p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-3.5"
        >
          <div className="relative flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search for help, guides or questions..."
              aria-label="Search help topics and FAQs"
              className="w-full bg-transparent pl-11 pr-4 py-2 text-[14.5px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="br-btn-primary rounded-xl px-7 py-2.5 text-[14px] font-bold shrink-0"
          >
            Search
          </button>
        </form>

        {/* Compact Getting Started Workflow Card */}
        <section className="br-card rounded-2xl px-5 sm:px-6 py-3.5 mb-3.5">
          <div className="flex flex-col xl:flex-row xl:items-center gap-5">
            <div className="flex items-start sm:items-center gap-4 flex-1 min-w-0">
              <div className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-accent">
                <Rocket size={28} strokeWidth={2} />
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="font-display text-[17.5px] font-bold text-ink">
                  Getting Started
                </h2>
                <p className="text-[13px] text-ink-muted mb-4">
                  Follow these simple steps to create your perfect project brief.
                </p>

                {/* 5 horizontal workflow steps */}
                <div className="relative grid grid-cols-1 sm:grid-cols-5 gap-3 sm:gap-2">
                  {/* Connector line on desktop */}
                  <div
                    className="hidden sm:block absolute top-[13px] left-[10%] right-[10%] h-px bg-line"
                    aria-hidden="true"
                  />
                  {GETTING_STARTED_STEPS.map((step) => (
                    <div
                      key={step.num}
                      className="relative flex sm:flex-col items-center gap-2.5 sm:gap-2 text-left sm:text-center"
                    >
                      <span className="relative z-10 inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-brand-soft text-[12px] font-extrabold text-brand-accent ring-4 ring-surface">
                        {step.num}
                      </span>
                      <span className="text-[12px] leading-[1.35] font-medium text-ink-secondary">
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="hidden xl:block h-20 w-px bg-line shrink-0" />

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center justify-center xl:justify-start gap-2 text-[14.5px] font-bold text-brand-accent hover:text-brand transition-colors whitespace-nowrap shrink-0 self-start sm:self-end xl:self-center"
            >
              <span>View Guide</span>
              <ArrowRight size={17} />
            </button>
          </div>
        </section>

        {/* Main 2-column content: Help Topics & FAQ Accordion */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-3.5">
          {/* Help Topics */}
          <section className="br-card rounded-2xl p-5">
            <div className="flex items-start gap-3 mb-2.5">
              <span className="mt-0.5 text-brand dark:text-brand-accent">
                <BookOpen size={22} strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="font-display text-[17.5px] font-bold text-ink">
                  Help Topics
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Explore detailed guides on different features.
                </p>
              </div>
            </div>

            {filteredTopics.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">
                No help topics match “{searchInput}”.
              </p>
            ) : (
              <ul className="divide-y divide-line/80">
                {filteredTopics.map((topic) => {
                  const Icon = getTopicIcon(topic.iconKey);
                  return (
                    <li key={topic.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedTopic(topic)}
                        className="w-full flex items-center justify-between gap-3 py-1.5 text-left rounded-lg px-1.5 -mx-1.5 hover:bg-brand-soft/40 transition-colors group"
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            size={17}
                            className="text-brand-accent shrink-0"
                            strokeWidth={2}
                          />
                          <span className="text-[14px] font-medium text-ink group-hover:text-brand-accent truncate">
                            {topic.title}
                          </span>
                        </span>
                        <ChevronRight
                          size={16}
                          className="text-ink-muted shrink-0 group-hover:translate-x-0.5 transition-transform"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Frequently Asked Questions */}
          <section className="br-card rounded-2xl p-5">
            <div className="flex items-start gap-3 mb-2.5">
              <span className="mt-0.5 text-brand dark:text-brand-accent">
                <HelpCircle size={22} strokeWidth={2.2} />
              </span>
              <div>
                <h2 className="font-display text-[17.5px] font-bold text-ink">
                  Frequently Asked Questions
                </h2>
                <p className="text-[13px] text-ink-muted">
                  Quick answers to common questions.
                </p>
              </div>
            </div>

            {filteredFaqs.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">
                No FAQs match “{searchInput}”.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredFaqs.map((faq) => {
                  const isOpen = activeFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className={`rounded-xl border transition-colors ${
                        isOpen
                          ? "border-brand-accent/40 bg-brand-soft/30"
                          : "border-line bg-surface-muted/45 hover:border-brand-accent/30"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setActiveFaqId((prev) =>
                            prev === faq.id ? null : faq.id
                          )
                        }
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left"
                      >
                        <span className="text-[13.5px] font-semibold text-ink">
                          {faq.question}
                        </span>
                        <ChevronDown
                          size={16}
                          className={`text-ink-muted shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-brand-accent" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 pt-0.5 text-[13px] leading-relaxed text-ink-secondary">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Bottom Support Bar */}
        <section className="br-card rounded-2xl px-5 sm:px-7 py-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-8">
            <button
              type="button"
              onClick={() => setSupportModal("contact")}
              className="flex items-center gap-3.5 text-left group"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-accent group-hover:scale-105 transition-transform">
                <Headphones size={21} strokeWidth={2} />
              </span>
              <span>
                <span className="block text-[14.5px] font-bold text-ink group-hover:text-brand-accent transition-colors">
                  Contact and Support
                </span>
                <span className="block text-[12.5px] text-ink-muted">
                  Need more help? We’re here for you.
                </span>
              </span>
            </button>

            <div className="hidden sm:block h-10 w-px bg-line" />

            <button
              type="button"
              onClick={() => setSupportModal("feedback")}
              className="flex items-center gap-3.5 text-left group"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-accent group-hover:scale-105 transition-transform">
                <Mail size={20} strokeWidth={2} />
              </span>
              <span>
                <span className="block text-[14.5px] font-bold text-brand-accent">
                  Send Feedback
                </span>
                <span className="block text-[12.5px] text-ink-muted">
                  Help us improve
                </span>
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSupportModal("center")}
            className="br-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-[14px] font-bold shrink-0"
          >
            <span>Visit Support Center</span>
            <ArrowRight size={16} />
          </button>
        </section>
      </div>

      {/* Topic Guide Modal */}
      <Modal
        open={Boolean(selectedTopic)}
        onClose={() => setSelectedTopic(null)}
        title={selectedTopic?.title ?? ""}
        subtitle={selectedTopic?.summary}
        footer={
          <button
            type="button"
            onClick={() => setSelectedTopic(null)}
            className="br-btn-primary rounded-xl px-5 py-2 text-sm font-bold"
          >
            Done Reading
          </button>
        }
      >
        {selectedTopic && (
          <div className="space-y-4 text-sm">
            <ol className="space-y-2.5">
              {selectedTopic.steps.map((step, idx) => (
                <li
                  key={step}
                  className="flex items-start gap-3 rounded-xl bg-surface-muted/65 p-3 text-ink-secondary"
                >
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-extrabold text-brand-accent">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
            <div className="rounded-xl border border-brand-accent/25 bg-brand-soft/45 p-3.5 text-ink">
              <strong className="text-brand-accent">Tip:</strong>{" "}
              {selectedTopic.tip}
            </div>
          </div>
        )}
      </Modal>

      {/* Getting Started Guide Modal */}
      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="Quick Start Guide"
        subtitle="Go from raw client message to clear project brief in five steps."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="br-btn-outline rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setGuideOpen(false);
                onNavigate("workspace");
              }}
              className="br-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold"
            >
              Open Workspace
              <ArrowRight size={15} />
            </button>
          </>
        }
      >
        <ol className="space-y-3 text-sm">
          {GETTING_STARTED_STEPS.map((s) => (
            <li
              key={s.num}
              className="flex items-center gap-3 rounded-xl bg-surface-muted/65 px-4 py-3 text-ink"
            >
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-white text-xs font-bold">
                {s.num}
              </span>
              <span className="font-semibold">{s.label}</span>
            </li>
          ))}
        </ol>
      </Modal>

      {/* Support / Feedback / Center Modal */}
      <Modal
        open={supportModal !== null}
        onClose={() => setSupportModal(null)}
        title={
          supportModal === "contact"
            ? "Contact & Support"
            : supportModal === "feedback"
            ? "Send Feedback"
            : "BriefReady Support Center"
        }
        subtitle={
          supportModal === "feedback"
            ? "Draft your feedback below and copy it to share (no backend endpoint connected yet)."
            : undefined
        }
        footer={
          supportModal === "feedback" ? (
            <>
              <button
                type="button"
                onClick={() => setSupportModal(null)}
                className="br-btn-outline rounded-xl px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCopyFeedback}
                disabled={!feedbackText.trim()}
                className="br-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold"
              >
                <Copy size={14} />
                Copy Feedback
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setSupportModal(null)}
              className="br-btn-primary rounded-xl px-5 py-2 text-sm font-bold"
            >
              Close
            </button>
          )
        }
      >
        {supportModal === "contact" && (
          <div className="space-y-3 text-sm text-ink-secondary leading-relaxed">
            <p>
              This local frontend build of BriefReady does not include a live
              support ticketing backend yet.
            </p>
            <div className="rounded-xl bg-surface-muted/70 p-4 space-y-1.5">
              <p className="font-bold text-ink">Recommended next checks:</p>
              <p>• Browse the 9 Help Topics for workflow guidance.</p>
              <p>• Check README.md in the project folder for backend setup notes.</p>
              <p>• Inspect Settings → Application Information for environment status.</p>
            </div>
          </div>
        )}

        {supportModal === "feedback" && (
          <textarea
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            rows={5}
            placeholder="Share a feature idea, workflow issue, or template suggestion..."
            className="br-input w-full rounded-xl p-3.5 text-sm"
          />
        )}

        {supportModal === "center" && (
          <div className="space-y-3 text-sm">
            <p className="text-ink-secondary leading-relaxed">
              Quick jump to all built-in BriefReady guides:
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              {HELP_TOPICS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    setSupportModal(null);
                    setSelectedTopic(topic);
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left text-[13px] font-semibold text-ink hover:border-brand-accent/40 hover:bg-brand-soft/40 transition-colors"
                >
                  <span className="truncate">{topic.title}</span>
                  <ChevronRight size={14} className="shrink-0 text-ink-muted" />
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
