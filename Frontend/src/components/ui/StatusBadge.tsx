import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  MinusCircle,
  ShieldAlert,
} from "lucide-react";
import type {
  BriefStatus,
  RequirementClassification,
  ScopeStatus,
} from "../../types/briefready";

export function BriefStatusBadge({ status }: { status: BriefStatus }) {
  const styles: Record<
    BriefStatus,
    { bg: string; text: string; icon: typeof CheckCircle2 }
  > = {
    Ready: {
      bg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/70 dark:border-emerald-800/60",
      text: "text-emerald-700 dark:text-emerald-300",
      icon: CheckCircle2,
    },
    "In Progress": {
      bg: "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200/70 dark:border-indigo-800/60",
      text: "text-indigo-700 dark:text-indigo-300",
      icon: Clock,
    },
    Completed: {
      bg: "bg-purple-50 dark:bg-purple-950/50 border-purple-200/70 dark:border-purple-800/60",
      text: "text-purple-700 dark:text-purple-300",
      icon: CheckCircle2,
    },
    Draft: {
      bg: "bg-slate-100 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700",
      text: "text-slate-600 dark:text-slate-300",
      icon: MinusCircle,
    },
  };

  const config = styles[status];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${config.bg} ${config.text}`}
    >
      <Icon size={13} strokeWidth={2.3} />
      {status}
    </span>
  );
}

export function RequirementBadge({
  classification,
}: {
  classification: RequirementClassification;
}) {
  const map: Record<
    RequirementClassification,
    { bg: string; text: string; icon: typeof CheckCircle2 }
  > = {
    Confirmed: {
      bg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/70",
      text: "text-emerald-700 dark:text-emerald-300",
      icon: CheckCircle2,
    },
    Unclear: {
      bg: "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70",
      text: "text-amber-700 dark:text-amber-300",
      icon: AlertCircle,
    },
    Missing: {
      bg: "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/70",
      text: "text-rose-700 dark:text-rose-300",
      icon: HelpCircle,
    },
    Unverified: {
      bg: "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800/70",
      text: "text-indigo-700 dark:text-indigo-300",
      icon: ShieldAlert,
    },
  };

  const config = map[classification];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${config.bg} ${config.text}`}
    >
      <Icon size={12} strokeWidth={2.3} />
      {classification}
    </span>
  );
}

export function ScopeStatusBadge({ status }: { status: ScopeStatus }) {
  const classes: Record<ScopeStatus, string> = {
    "In Scope":
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
    "Out of Scope":
      "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700",
    "Needs Confirmation":
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${classes[status]}`}
    >
      {status}
    </span>
  );
}
