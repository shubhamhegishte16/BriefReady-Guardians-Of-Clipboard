import {
  ArrowRight,
  Check,
  ChevronRight,
  FileText,
  Globe,
  LayoutGrid,
  Lightbulb,
  Loader2,
  Palette,
  PenTool,
  ShoppingCart,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DecorativeShapes } from "../components/layout/DecorativeShapes";
import { TopHeaderActions } from "../components/layout/TopHeaderActions";
import { SAMPLE_REQUESTS } from "../data/seedData";
import type {
  PageRoute,
  SettingsDomain,
  UserProfile,
  WorkspaceDomain,
} from "../types/briefready";

interface WorkspacePageProps {
  profile: UserProfile;
  defaultDomain: SettingsDomain;
  initialMessage?: string;
  initialDomain?: WorkspaceDomain;
  isAnalyzing?: boolean;
  analysisError?: string;
  onNavigate: (route: PageRoute) => void;
  onOpenMobileMenu: () => void;
  onAnalyze: (
    message: string,
    domain: WorkspaceDomain,
    options?: { maskPii?: boolean }
  ) => Promise<void> | void;
}

const DOMAIN_OPTIONS: {
  value: WorkspaceDomain;
  label: string;
  icon: typeof Globe;
}[] = [
  { value: "Website", label: "Website", icon: Globe },
  { value: "Mobile App", label: "Mobile App", icon: Smartphone },
  { value: "Branding", label: "Branding", icon: PenTool },
  { value: "General Software", label: "General Software", icon: LayoutGrid },
];

function mapSettingsDomain(domain: SettingsDomain): WorkspaceDomain {
  if (domain === "UI/UX") return "Branding";
  return domain;
}

export function WorkspacePage({
  profile,
  defaultDomain,
  initialMessage = "",
  initialDomain,
  isAnalyzing = false,
  analysisError = "",
  onNavigate,
  onOpenMobileMenu,
  onAnalyze,
}: WorkspacePageProps) {
  const [message, setMessage] = useState(initialMessage);
  const [selectedDomain, setSelectedDomain] = useState<WorkspaceDomain | null>(
    initialDomain ?? mapSettingsDomain(defaultDomain)
  );
  const [maskPii, setMaskPii] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialMessage) {
      setMessage(initialMessage);
    }
  }, [initialMessage]);

  useEffect(() => {
    if (initialDomain) {
      setSelectedDomain(initialDomain);
    } else {
      setSelectedDomain(mapSettingsDomain(defaultDomain));
    }
  }, [initialDomain, defaultDomain]);

  const charCount = message.length;

  function handleSampleSelect(sampleText: string, domain: WorkspaceDomain) {
    setMessage(sampleText);
    setSelectedDomain(domain);
    setError("");
  }

  function handleSubmit() {
    if (isAnalyzing) return;
    if (!message.trim()) {
      setError("Paste a client message or try a sample request before analyzing.");
      return;
    }
    setError("");
    void onAnalyze(message.trim(), selectedDomain ?? "General Software", {
      maskPii,
    });
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 sm:px-8 lg:px-10 pt-4 pb-8">
      <DecorativeShapes variant="workspace" />

      <div className="relative z-10 max-w-[1160px] mx-auto">
        <TopHeaderActions
          profile={profile}
          onNavigate={onNavigate}
          onOpenMobileMenu={onOpenMobileMenu}
        />

        {/* Hero section */}
        <section className="relative grid lg:grid-cols-[1.2fr_0.85fr] gap-4 items-center pt-1 pb-5">
          <div className="relative z-10 min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand-accent mb-3.5">
              <Sparkles size={13} className="text-amber-400 fill-amber-400" />
              <span>AI-Powered Project Brief Generator</span>
            </div>

            <h1 className="font-display text-[36px] sm:text-[46px] lg:text-[52px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink">
              Let’s understand
              <br />
              your <span className="text-brand-accent">project.</span>
            </h1>

            <p className="mt-3 max-w-[460px] text-[15.5px] sm:text-[17px] leading-[1.48] text-ink-secondary">
              Paste your client’s request and BriefReady will turn it into a
              clear, structured project brief.
            </p>
          </div>

          {/* Right floating illustration matching 01-workspace.png */}
          <div
            className="hidden md:flex relative h-[196px] items-center justify-end pr-2 lg:pr-4 select-none"
            aria-hidden="true"
          >
            {/* Client Request Card */}
            <div className="relative z-10 w-[188px] rounded-2xl bg-surface border border-line/90 shadow-elevated p-4 -rotate-[9deg] -translate-y-1">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-brand-accent text-white">
                  <FileText size={13} strokeWidth={2.4} />
                </span>
                <span className="text-[13px] font-bold text-ink">
                  Client Request
                </span>
              </div>
              <div className="space-y-2.5">
                <div className="h-[6px] w-[88%] rounded-full bg-line" />
                <div className="h-[6px] w-[72%] rounded-full bg-line" />
                <div className="h-[6px] w-[92%] rounded-full bg-line" />
                <div className="h-[6px] w-[64%] rounded-full bg-line" />
                <div className="h-[6px] w-[84%] rounded-full bg-line" />
                <div className="h-[6px] w-[52%] rounded-full bg-line" />
              </div>
            </div>

            {/* Get a clear project brief badge */}
            <div className="relative z-20 -ml-2 -translate-y-11 rotate-[11deg] flex items-center gap-2.5 rounded-2xl bg-surface border border-line/80 shadow-elevated px-3.5 py-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check size={15} strokeWidth={3} />
              </span>
              <span className="text-[12px] font-bold leading-tight text-ink">
                Get a clear
                <br />
                project brief
              </span>
            </div>
          </div>
        </section>

        {/* Main Workspace Card */}
        <section className="relative z-10 br-card rounded-[20px] p-4 sm:p-6">
          {/* Step 1 */}
          <div>
            <div className="flex items-center gap-3 mb-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[14px] font-extrabold text-brand-accent">
                1
              </span>
              <label
                htmlFor="client-message-input"
                className="text-[15.5px] sm:text-[16.5px] font-bold text-ink"
              >
                Paste Client Message
              </label>
            </div>

            <div className="relative">
              <textarea
                id="client-message-input"
                value={message}
                maxLength={5000}
                disabled={isAnalyzing}
                onChange={(e) => {
                  setMessage(e.target.value.slice(0, 5000));
                  if (error) setError("");
                }}
                placeholder='e.g. "Build a modern website for my clothing brand. I need it quickly and my budget is tight."'
                className="br-input w-full min-h-[96px] resize-y rounded-2xl px-4 py-3 pb-7 text-[14.5px] leading-relaxed disabled:opacity-65 disabled:cursor-not-allowed"
              />
              <span
                className={`absolute bottom-2.5 right-4 text-xs font-semibold ${
                  charCount >= 5000 ? "text-rose-500" : "text-ink-muted"
                }`}
              >
                {charCount} / 5000
              </span>
            </div>
          </div>

          {/* Step 2 */}
          <div className="mt-4">
            <div className="flex items-center gap-3 mb-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[14px] font-extrabold text-brand-accent">
                2
              </span>
              <span className="text-[15.5px] sm:text-[16.5px] font-bold text-ink">
                Select Project Domain{" "}
                <span className="font-normal text-ink-muted text-[13.5px]">
                  (Optional)
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
              {DOMAIN_OPTIONS.map(({ value, label, icon: Icon }) => {
                const isSelected = selectedDomain === value;
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() =>
                      setSelectedDomain((prev) =>
                        prev === value ? null : value
                      )
                    }
                    className={`min-w-0 flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[13.5px] font-semibold transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                      isSelected
                        ? "border-brand-accent bg-brand-soft/80 text-brand-accent shadow-sm"
                        : "border-line bg-surface text-ink hover:border-brand-accent/40 hover:bg-surface-muted/60"
                    }`}
                  >
                    <Icon
                      size={16}
                      className={`shrink-0 ${
                        isSelected ? "text-brand-accent" : "text-ink"
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Divider */}
          <div className="my-4 border-t border-line" />

          {/* Sample Requests */}
          <div>
            <div className="flex items-center gap-2 text-[14px] font-bold text-ink mb-2.5">
              <Lightbulb size={17} className="text-brand-accent" />
              <span>Try a sample request</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {SAMPLE_REQUESTS.map((sample) => {
                const Icon =
                  sample.iconKey === "cart"
                    ? ShoppingCart
                    : sample.iconKey === "phone"
                    ? Smartphone
                    : Palette;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() =>
                      handleSampleSelect(sample.text, sample.domain)
                    }
                    className="group min-w-0 flex items-start gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 text-left transition-all hover:border-brand-accent/45 hover:bg-brand-soft/35 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft/75 text-brand-accent">
                      <Icon size={16} strokeWidth={2.1} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13.5px] font-bold text-ink">
                        {sample.title}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-[1.38] text-ink-muted">
                        {sample.description}
                      </span>
                    </span>
                    <ChevronRight
                      size={16}
                      className="mt-2.5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-accent"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer / Analyze CTA */}
          <div className="mt-5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="space-y-1.5 text-[12.5px] min-w-0">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={maskPii}
                  disabled={isAnalyzing}
                  onChange={(e) => setMaskPii(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-line-strong text-brand-accent focus:ring-brand-accent"
                />
                <span>Mask client PII (emails, phones, URLs) before AI analysis</span>
              </label>
              {error || analysisError ? (
                <p className="font-semibold text-rose-600 dark:text-rose-400">
                  {error || analysisError}
                </p>
              ) : (
                <p className="text-ink-muted">
                  Powered by Gemini 3.5 Flash-Lite with source-quote verification.
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={isAnalyzing}
              onClick={handleSubmit}
              className="br-btn-primary inline-flex items-center justify-center gap-2.5 rounded-xl px-6 py-2.5 text-[14.5px] font-bold shrink-0 disabled:opacity-65 disabled:cursor-not-allowed"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles size={17} className="fill-current" />
                  <span>Analyze Request</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
