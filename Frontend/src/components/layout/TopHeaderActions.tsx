import { Bell, ChevronDown, Menu, Settings, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PageRoute, UserProfile } from "../../types/briefready";
import { getInitials } from "../../utils/storage";

interface TopHeaderActionsProps {
  profile: UserProfile;
  onNavigate: (route: PageRoute) => void;
  onOpenMobileMenu: () => void;
  showNotifications?: boolean;
  showChevron?: boolean;
  briefsCount?: number;
}

export function TopHeaderActions({
  profile,
  onNavigate,
  onOpenMobileMenu,
  showNotifications = false,
  showChevron = false,
  briefsCount = 0,
}: TopHeaderActionsProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initials = getInitials(profile.displayName);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative z-20 flex items-center justify-between lg:justify-end gap-3 mb-1"
    >
      {/* Mobile menu trigger */}
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl br-card text-ink hover:bg-surface-muted"
        aria-label="Open navigation menu"
      >
        <Menu size={20} />
      </button>

      <div className="flex items-center gap-2.5 ml-auto">
        {showNotifications && (
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-surface-muted transition-colors"
              aria-label="Workspace notifications"
            >
              <Bell size={20} strokeWidth={1.9} />
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-canvas" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl br-card shadow-elevated p-4 z-40">
                <p className="text-sm font-bold text-ink mb-2">
                  Workspace Activity
                </p>
                <div className="rounded-xl bg-surface-muted/80 p-3 text-xs text-ink-secondary space-y-1">
                  <p className="font-semibold text-ink">
                    Local storage active ({briefsCount}{" "}
                    {briefsCount === 1 ? "brief" : "briefs"})
                  </p>
                  <p>
                    Briefs are saved directly in your browser until a FastAPI +
                    Gemini backend is connected.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-full focus:outline-none group"
            aria-label="Profile menu"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink text-canvas font-bold text-sm shadow-sm transition-transform group-hover:scale-105">
              {initials ? initials : <User size={18} strokeWidth={2.2} />}
            </span>
            {showChevron && (
              <ChevronDown
                size={15}
                className="text-ink-secondary group-hover:text-ink"
              />
            )}
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl br-card shadow-elevated p-3 z-40">
              <div className="px-2 py-2 border-b border-line mb-2">
                <p className="text-sm font-bold text-ink truncate">
                  {profile.displayName || "Guest User"}
                </p>
                <p className="text-xs text-ink-muted truncate">
                  {profile.email || "No email set (local workspace)"}
                </p>
                <span className="mt-1.5 inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand-accent">
                  {profile.workspaceLabel || "Local Workspace"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate("settings");
                }}
                className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-ink hover:bg-brand-soft/70 transition-colors"
              >
                <Settings size={16} />
                <span>Manage Profile & Settings</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
