import {
  Clock,
  HelpCircle,
  LayoutGrid,
  LayoutTemplate,
  Settings,
  X,
  Zap,
} from "lucide-react";
import type { PageRoute } from "../../types/briefready";

interface SidebarProps {
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  route: PageRoute;
  label: string;
  icon: typeof LayoutGrid;
}[] = [
  { route: "workspace", label: "Workspace", icon: LayoutGrid },
  { route: "past-briefs", label: "Past Briefs", icon: Clock },
  { route: "templates", label: "Templates", icon: LayoutTemplate },
  { route: "settings", label: "Settings", icon: Settings },
  { route: "help", label: "Help", icon: HelpCircle },
];

export function BriefReadyLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 38"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6 5C6 2.79086 7.79086 1 10 1H22.5C28.8513 1 34 6.14873 34 12.5C34 18.8513 28.8513 24 22.5 24H15.5C10.2533 24 6 28.2533 6 33.5V5Z"
        fill="var(--text-primary)"
      />
      <path
        d="M6 33.5C6 28.2533 10.2533 24 15.5 24H21.5C26.7467 24 31 28.2533 31 33.5C31 35.9853 28.9853 38 26.5 38H10.5C8.01472 38 6 35.9853 6 33.5Z"
        fill="var(--text-primary)"
      />
      <path
        d="M15.5 24C10.2533 24 6 28.2533 6 33.5L6 20C6 15.5817 9.58172 12 14 12H21.5C26.1944 12 30 15.8056 30 20.5C30 20.5 27.5 24 21.5 24H15.5Z"
        fill="var(--bg-sidebar)"
        fillOpacity="0.18"
      />
      <path
        d="M11 33.5C11 30.4624 13.4624 28 16.5 28H23C25.2091 28 27 29.7909 27 32C27 34.2091 25.2091 36 23 36H11V33.5Z"
        fill="var(--bg-sidebar)"
        fillOpacity="0.92"
      />
    </svg>
  );
}

export function Sidebar({
  activeRoute,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const effectiveActive: PageRoute =
    activeRoute === "analysis" ? "workspace" : activeRoute;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar border-r border-line px-4 py-6 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-2 mb-9">
        <button
          type="button"
          onClick={() => {
            onNavigate("workspace");
            onCloseMobile();
          }}
          className="flex items-center gap-3 text-left group focus:outline-none"
          aria-label="Go to BriefReady Workspace"
        >
          <BriefReadyLogo className="w-[30px] h-[32px] shrink-0 transition-transform group-hover:scale-[1.03]" />
          <span className="font-display text-[21px] font-extrabold tracking-[-0.03em] text-ink">
            BriefReady
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-muted"
          aria-label="Close navigation menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1.5">
        {NAV_ITEMS.map(({ route, label, icon: Icon }) => {
          const isActive = effectiveActive === route;
          return (
            <button
              key={route}
              type="button"
              onClick={() => {
                onNavigate(route);
                onCloseMobile();
              }}
              aria-current={isActive ? "page" : undefined}
              className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-[15px] transition-colors ${
                isActive
                  ? "bg-brand-soft text-brand-accent font-semibold"
                  : "text-ink font-medium hover:bg-surface-muted/80"
              }`}
            >
              <Icon
                size={19}
                strokeWidth={isActive ? 2.2 : 1.85}
                className={isActive ? "text-brand-accent" : "text-ink"}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom informational panel */}
      <div className="mt-6 rounded-2xl bg-[#f0eff5] dark:bg-surface-muted px-4 py-4 border border-line/60">
        <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg text-brand-accent">
          <Zap size={20} className="fill-current" />
        </div>
        <p className="text-[13px] leading-[1.45] font-medium text-ink-secondary">
          Turn vague ideas
          <br />
          to clear project briefs.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-[232px]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#121530]/45 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[256px] max-w-[82vw] h-full shadow-elevated">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
