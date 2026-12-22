import { useCallback, useEffect, useMemo, useState } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { ToastStack } from "./components/ui/Toast";
import { BriefAnalysisPage } from "./pages/BriefAnalysisPage";
import { HelpPage } from "./pages/HelpPage";
import { PastBriefsPage } from "./pages/PastBriefsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TemplatesPage } from "./pages/TemplatesPage";
import { WorkspacePage } from "./pages/WorkspacePage";
import type {
  AppSettings,
  BriefTemplate,
  PageRoute,
  ProjectBrief,
  ToastMessage,
  WorkspaceDomain,
} from "./types/briefready";
import { DEFAULT_SETTINGS, DEFAULT_TEMPLATES } from "./data/seedData";
import {
  clearAllBriefHistory,
  createBriefFromTemplate,
  dedupeTemplatesById,
  getAllTemplates,
  hasStoredLocalSettings,
  loadBriefs,
  loadBriefsFromIndexedDB,
  loadCustomTemplates,
  loadSettings,
  saveBriefs,
  saveCustomTemplates,
  saveSettings,
  syncBriefsToIndexedDB,
  uid,
} from "./utils/storage";
import {
  analyzeClientRequest,
  clearBriefsOnBackend,
  createTemplateOnBackend,
  deleteBriefOnBackend,
  deleteTemplateOnBackend,
  duplicateBriefOnBackend,
  fetchBriefsFromBackend,
  fetchSettingsFromBackend,
  fetchTemplatesFromBackend,
  resetSettingsOnBackend,
  saveBriefToBackend,
  saveSettingsToBackend,
  updateTemplateOnBackend,
} from "./services/api";

const VALID_ROUTES: PageRoute[] = [
  "workspace",
  "analysis",
  "past-briefs",
  "templates",
  "settings",
  "help",
];

function getInitialRoute(): PageRoute {
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  if (VALID_ROUTES.includes(raw as PageRoute) && raw !== "analysis") {
    return raw as PageRoute;
  }
  return "workspace";
}

function App() {
  const [route, setRoute] = useState<PageRoute>(getInitialRoute);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [briefs, setBriefs] = useState<ProjectBrief[]>(() => loadBriefs());
  const [builtInTemplates, setBuiltInTemplates] =
    useState<BriefTemplate[]>(DEFAULT_TEMPLATES);
  const [customTemplates, setCustomTemplates] = useState<BriefTemplate[]>(() =>
    loadCustomTemplates()
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  // Analysis screen state
  const [activeBrief, setActiveBrief] = useState<ProjectBrief | null>(null);
  const [analysisMode, setAnalysisMode] = useState<"view" | "edit">("edit");
  const [analysisBackRoute, setAnalysisBackRoute] =
    useState<PageRoute>("workspace");

  // Workspace prefill & analysis state
  const [workspacePrefill, setWorkspacePrefill] = useState<{
    message: string;
    domain?: WorkspaceDomain;
  }>({ message: "" });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const allTemplates = useMemo(
    () => getAllTemplates(customTemplates, builtInTemplates),
    [customTemplates, builtInTemplates]
  );

  // Apply light/dark theme attribute to root
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", settings.appearance);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        "content",
        settings.appearance === "dark" ? "#111322" : "#fbf8f2"
      );
    }
  }, [settings.appearance]);

  // Hydrate / sync briefs with Backend SQLite + IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const remoteBriefs = await fetchBriefsFromBackend();
        if (cancelled) return;
        if (remoteBriefs.length > 0) {
          setBriefs(remoteBriefs);
          saveBriefs(remoteBriefs);
          return;
        }
        // Seed backend with existing local briefs if backend is currently empty
        const local = loadBriefs();
        if (local.length > 0) {
          await Promise.allSettled(local.map((b) => saveBriefToBackend(b)));
        }
      } catch {
        // Backend offline: fall back to IndexedDB / localStorage
        const idbBriefs = await loadBriefsFromIndexedDB();
        if (cancelled) return;
        if (idbBriefs && idbBriefs.length > 0) {
          setBriefs(idbBriefs);
        } else {
          void syncBriefsToIndexedDB(loadBriefs());
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate / sync templates with Backend SQLite (fallback to defaults + localStorage)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const remoteTemplates = await fetchTemplatesFromBackend();
        if (cancelled) return;

        const remoteBuiltIns = dedupeTemplatesById(
          remoteTemplates.filter((t) => !t.isCustom)
        );
        const remoteCustom = dedupeTemplatesById(
          remoteTemplates.filter((t) => Boolean(t.isCustom))
        );
        const effectiveBuiltIns =
          remoteBuiltIns.length > 0 ? remoteBuiltIns : DEFAULT_TEMPLATES;
        const builtInIds = new Set(effectiveBuiltIns.map((t) => t.id));
        const remoteCustomIds = new Set(remoteCustom.map((t) => t.id));

        if (remoteBuiltIns.length > 0) {
          setBuiltInTemplates(remoteBuiltIns);
        }

        const localCustom = loadCustomTemplates();
        const localOnlyCustom = localCustom.filter(
          (t) => !remoteCustomIds.has(t.id) && !builtInIds.has(t.id)
        );

        let mergedCustom = remoteCustom;
        if (localOnlyCustom.length > 0) {
          const syncResults = await Promise.allSettled(
            localOnlyCustom.map((tpl) => {
              const {
                isCustom: _isCustom,
                createdAt: _createdAt,
                updatedAt: _updatedAt,
                ...payload
              } = tpl;
              return createTemplateOnBackend(payload);
            })
          );
          if (cancelled) return;

          const syncedOrLocal = localOnlyCustom.map((tpl, idx) => {
            const result = syncResults[idx];
            return result.status === "fulfilled" ? result.value : tpl;
          });
          mergedCustom = dedupeTemplatesById([
            ...syncedOrLocal,
            ...remoteCustom,
          ]);
        }

        setCustomTemplates(mergedCustom);
        saveCustomTemplates(mergedCustom);
      } catch {
        // Backend offline: keep built-in defaults + localStorage custom templates
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Hydrate / sync settings with Backend SQLite (fallback to localStorage)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const remote = await fetchSettingsFromBackend();
        if (cancelled) return;
        if (remote.updatedAt) {
          setSettings(remote);
          saveSettings(remote);
          return;
        }
        // Backend has no saved record yet: seed it if localStorage already has user preferences
        if (hasStoredLocalSettings()) {
          const local = loadSettings();
          const { updatedAt: _updatedAt, ...payload } = local;
          try {
            const seeded = await saveSettingsToBackend(payload);
            if (!cancelled) {
              setSettings(seeded);
              saveSettings(seeded);
            }
          } catch {
            // Keep local settings intact if seeding fails
          }
        }
      } catch {
        // Backend offline: keep localStorage / default settings
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync browser hash navigation
  useEffect(() => {
    function handleHashChange() {
      const raw = window.location.hash.replace(/^#\/?/, "").trim();
      if (raw === "analysis") return;
      if (VALID_ROUTES.includes(raw as PageRoute)) {
        setRoute(raw as PageRoute);
      } else {
        setRoute("workspace");
      }
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const notify = useCallback(
    (text: string, tone: ToastMessage["tone"] = "success") => {
      const id = uid("toast");
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((nextRoute: PageRoute) => {
    setRoute(nextRoute);
    setMobileMenuOpen(false);
    window.location.hash = `#/${nextRoute}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Screen 01 -> Screen 02 via FastAPI + Gemini
  const handleAnalyzeRequest = useCallback(
    async (
      message: string,
      domain: WorkspaceDomain,
      options?: { maskPii?: boolean }
    ) => {
      if (isAnalyzing) return;
      setIsAnalyzing(true);
      setAnalysisError("");
      setWorkspacePrefill({ message, domain });

      try {
        const analyzedBrief = await analyzeClientRequest(
          message,
          domain,
          { ...options, detailLevel: settings.detailLevel }
        );
        setBriefs((prev) => {
          const next = [analyzedBrief, ...prev];
          saveBriefs(next);
          return next;
        });
        void saveBriefToBackend(analyzedBrief).catch(() => {});
        setActiveBrief(analyzedBrief);
        setAnalysisMode("edit");
        setAnalysisBackRoute("workspace");
        navigate("analysis");
        notify("Brief analyzed with Gemini 3.5 Flash-Lite and saved locally.");
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to analyze request. Please try again.";
        setAnalysisError(errorMessage);
        notify(errorMessage, "warning");
      } finally {
        setIsAnalyzing(false);
      }
    },
    [isAnalyzing, navigate, notify, settings.detailLevel]
  );

  // Screen 02 save
  const handleSaveBrief = useCallback(
    (updated: ProjectBrief) => {
      setBriefs((prev) => {
        const exists = prev.some((b) => b.id === updated.id);
        const next = exists
          ? prev.map((b) => (b.id === updated.id ? updated : b))
          : [updated, ...prev];
        saveBriefs(next);
        return next;
      });
      setActiveBrief(updated);
      void saveBriefToBackend(updated)
        .then(() => {
          notify("Project brief saved.");
        })
        .catch(() => {
          notify("Project brief saved locally (backend offline).", "info");
        });
    },
    [notify]
  );

  // Screen 03 actions
  const handleOpenBrief = useCallback(
    (brief: ProjectBrief, mode: "view" | "edit") => {
      setActiveBrief(brief);
      setAnalysisMode(mode);
      setAnalysisBackRoute("past-briefs");
      navigate("analysis");
    },
    [navigate]
  );

  const handleDuplicateBrief = useCallback(
    (briefId: string) => {
      void duplicateBriefOnBackend(briefId)
        .then((copy) => {
          setBriefs((prev) => {
            const next = [copy, ...prev];
            saveBriefs(next);
            return next;
          });
          notify("Brief duplicated as a new draft.");
        })
        .catch(() => {
          setBriefs((prev) => {
            const target = prev.find((b) => b.id === briefId);
            if (!target) return prev;
            const now = new Date().toISOString();
            const copy: ProjectBrief = {
              ...target,
              id: uid("brief"),
              title: `${target.title} (Copy)`,
              status: "Draft",
              createdAt: now,
              updatedAt: now,
            };
            const next = [copy, ...prev];
            saveBriefs(next);
            return next;
          });
          notify("Brief duplicated locally (backend offline).", "info");
        });
    },
    [notify]
  );

  const handleDeleteBrief = useCallback(
    (briefId: string) => {
      setBriefs((prev) => {
        const next = prev.filter((b) => b.id !== briefId);
        saveBriefs(next);
        return next;
      });
      setActiveBrief((prev) => (prev?.id === briefId ? null : prev));
      void deleteBriefOnBackend(briefId)
        .then(() => {
          notify("Brief deleted.", "info");
        })
        .catch(() => {
          notify("Brief deleted locally (backend offline).", "info");
        });
    },
    [notify]
  );

  // Screen 04 actions
  const handleUseTemplate = useCallback(
    (template: BriefTemplate) => {
      const generatedBrief = createBriefFromTemplate(template);
      setActiveBrief(generatedBrief);
      setAnalysisMode("edit");
      setAnalysisBackRoute("templates");
      navigate("analysis");
      notify(`Loaded "${template.title}" template into Brief Analysis.`);
    },
    [navigate, notify]
  );

  const handleCreateTemplate = useCallback(
    async (template: BriefTemplate): Promise<void> => {
      const {
        isCustom: _isCustom,
        createdAt: _createdAt,
        updatedAt: _updatedAt,
        ...payload
      } = template;

      try {
        const created = await createTemplateOnBackend(payload);
        setCustomTemplates((prev) => {
          const next = dedupeTemplatesById([created, ...prev]);
          saveCustomTemplates(next);
          return next;
        });
        notify(`Custom template "${created.title}" saved.`);
      } catch {
        setCustomTemplates((prev) => {
          const next = dedupeTemplatesById([template, ...prev]);
          saveCustomTemplates(next);
          return next;
        });
        notify(
          `Custom template "${template.title}" saved locally (backend offline).`,
          "info"
        );
      }
    },
    [notify]
  );

  const handleUpdateTemplate = useCallback(
    async (template: BriefTemplate): Promise<boolean> => {
      if (!template.isCustom) {
        notify("Built-in templates are read-only and cannot be modified.", "warning");
        return false;
      }

      const {
        id,
        isCustom: _isCustom,
        createdAt: _createdAt,
        updatedAt: _updatedAt,
        ...payload
      } = template;

      try {
        const updated = await updateTemplateOnBackend(id, payload);
        setCustomTemplates((prev) => {
          const next = dedupeTemplatesById(
            prev.map((item) => (item.id === id ? updated : item))
          );
          saveCustomTemplates(next);
          return next;
        });
        notify(`Custom template "${updated.title}" updated.`);
        return true;
      } catch (err) {
        if (err instanceof TypeError) {
          setCustomTemplates((prev) => {
            const next = dedupeTemplatesById(
              prev.map((item) => (item.id === id ? template : item))
            );
            saveCustomTemplates(next);
            return next;
          });
          notify(
            `Custom template "${template.title}" updated locally (backend offline).`,
            "info"
          );
          return true;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Failed to update custom template.";
        notify(message, "warning");
        return false;
      }
    },
    [notify]
  );

  const handleDeleteTemplate = useCallback(
    async (templateId: string): Promise<boolean> => {
      const target = allTemplates.find((item) => item.id === templateId);
      if (!target || !target.isCustom) {
        notify("Built-in templates are read-only and cannot be deleted.", "warning");
        return false;
      }

      try {
        await deleteTemplateOnBackend(templateId);
        setCustomTemplates((prev) => {
          const next = prev.filter((item) => item.id !== templateId);
          saveCustomTemplates(next);
          return next;
        });
        notify(`Custom template "${target.title}" deleted.`, "info");
        return true;
      } catch (err) {
        if (err instanceof TypeError) {
          setCustomTemplates((prev) => {
            const next = prev.filter((item) => item.id !== templateId);
            saveCustomTemplates(next);
            return next;
          });
          notify(
            `Custom template "${target.title}" deleted locally (backend offline).`,
            "info"
          );
          return true;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Failed to delete custom template.";
        notify(message, "warning");
        return false;
      }
    },
    [allTemplates, notify]
  );

  // Screen 05 actions
  const applyThemeAttribute = useCallback((mode: "light" | "dark") => {
    document.documentElement.setAttribute("data-theme", mode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", mode === "dark" ? "#111322" : "#fbf8f2");
    }
  }, []);

  const handleSaveSettings = useCallback(
    async (next: AppSettings): Promise<boolean> => {
      const { updatedAt: _updatedAt, ...payload } = next;
      try {
        const saved = await saveSettingsToBackend(payload);
        setSettings(saved);
        saveSettings(saved);
        applyThemeAttribute(saved.appearance);
        notify("Settings saved successfully.");
        return true;
      } catch (err) {
        if (err instanceof TypeError) {
          // Backend unreachable: fall back to localStorage persistence
          setSettings(next);
          saveSettings(next);
          applyThemeAttribute(next.appearance);
          notify("Settings saved locally (backend offline).", "info");
          return true;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Failed to save settings. Please check your inputs.";
        notify(message, "warning");
        return false;
      }
    },
    [applyThemeAttribute, notify]
  );

  const handleResetSettings = useCallback(async (): Promise<void> => {
    try {
      const reset = await resetSettingsOnBackend();
      setSettings(reset);
      saveSettings(reset);
      applyThemeAttribute(reset.appearance);
      notify("Settings reset to defaults.");
    } catch {
      setSettings(DEFAULT_SETTINGS);
      saveSettings(DEFAULT_SETTINGS);
      applyThemeAttribute(DEFAULT_SETTINGS.appearance);
      notify("Settings reset to defaults locally (backend offline).", "info");
    }
  }, [applyThemeAttribute, notify]);

  const handlePreviewAppearance = useCallback(
    (mode: "light" | "dark") => {
      applyThemeAttribute(mode);
      setSettings((prev) => {
        if (prev.appearance === mode) return prev;
        const next = { ...prev, appearance: mode };
        saveSettings(next);
        return next;
      });
      void saveSettingsToBackend({ appearance: mode }).catch(() => {});
    },
    [applyThemeAttribute]
  );

  const handleClearHistory = useCallback(async (): Promise<void> => {
    clearAllBriefHistory();
    setBriefs([]);
    setActiveBrief(null);
    try {
      await clearBriefsOnBackend();
      notify("All saved briefs cleared.", "info");
    } catch {
      notify("Saved briefs cleared locally (backend offline).", "info");
    }
  }, [notify]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Sidebar
        activeRoute={route}
        onNavigate={navigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="lg:pl-[232px] min-h-screen overflow-x-hidden">
        {route === "workspace" && (
          <WorkspacePage
            profile={settings.profile}
            defaultDomain={settings.defaultDomain}
            initialMessage={workspacePrefill.message}
            initialDomain={workspacePrefill.domain}
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            onNavigate={navigate}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onAnalyze={handleAnalyzeRequest}
          />
        )}

        {route === "analysis" && activeBrief && (
          <BriefAnalysisPage
            brief={activeBrief}
            settings={settings}
            mode={analysisMode}
            backRoute={analysisBackRoute}
            onNavigate={navigate}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onSaveBrief={handleSaveBrief}
            onNotify={notify}
          />
        )}

        {route === "analysis" && !activeBrief && (
          <WorkspacePage
            profile={settings.profile}
            defaultDomain={settings.defaultDomain}
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            onNavigate={navigate}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onAnalyze={handleAnalyzeRequest}
          />
        )}

        {route === "past-briefs" && (
          <PastBriefsPage
            profile={settings.profile}
            briefs={briefs}
            onNavigate={navigate}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenBrief={handleOpenBrief}
            onDuplicateBrief={handleDuplicateBrief}
            onDeleteBrief={handleDeleteBrief}
          />
        )}

        {route === "templates" && (
          <TemplatesPage
            profile={settings.profile}
            templates={allTemplates}
            onNavigate={navigate}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onUseTemplate={handleUseTemplate}
            onCreateTemplate={handleCreateTemplate}
            onUpdateTemplate={handleUpdateTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
        )}

        {route === "settings" && (
          <SettingsPage
            settings={settings}
            briefsCount={briefs.length}
            onNavigate={navigate}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onSaveSettings={handleSaveSettings}
            onResetSettings={handleResetSettings}
            onPreviewAppearance={handlePreviewAppearance}
            onClearHistory={handleClearHistory}
          />
        )}

        {route === "help" && (
          <HelpPage
            profile={settings.profile}
            onNavigate={navigate}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onNotify={notify}
          />
        )}
      </main>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
