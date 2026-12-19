"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { demoColumns, demoNodes, type DemoNode, type DemoColumn } from "@/lib/demo/data";
import { type GeneratedPlan } from "./plan";

const STORAGE_KEY = "nf-plan";

type OnboardingContextValue = {
  boardTasks: DemoNode[];
  saveTasks: (tasks: DemoNode[]) => void;
  /** План, созданный диспетчером из идеи пользователя. null — демо-проект. */
  plan: GeneratedPlan | null;
  /** true, когда localStorage прочитан. */
  hydrated: boolean;
  savePlan: (plan: GeneratedPlan) => void;
  clearPlan: () => void;
  /** Колонки канбана: стадии из плана либо демо-стадии. */
  columns: DemoColumn[];
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

function stagesToColumns(stages: GeneratedPlan["stages"]): DemoColumn[] {
  return stages.map((stage) => {
    const style = demoColumns.find((column) => column.key === stage.key);
    return {
      key: stage.key,
      label: stage.label,
      hint: stage.hint,
      dotClass: style?.dotClass ?? "bg-slate-400",
      textClass: style?.textClass ?? "text-foreground/80",
      borderClass: style?.borderClass ?? "border-slate-400/20",
      softClass: style?.softClass ?? "bg-slate-400/10",
    };
  });
}

function readStoredPlan(): GeneratedPlan | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GeneratedPlan;
    if (!parsed || (parsed.version !== 2 && parsed.version !== 1) || !Array.isArray(parsed.tasks)) {
      return null;
    }
    return { ...parsed, version: 2 };
  } catch {
    return null;
  }
}

export function OnboardingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [plan, setPlan] = useState<GeneratedPlan | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [demoTasks, setDemoTasks] = useState(() => demoNodes.filter(n => ["task", "bug", "story"].includes(n.type)));

  useEffect(() => {
    setPlan(readStoredPlan());
    try {
      const stored = JSON.parse(localStorage.getItem("nf-findings-tasks") ?? "null");
      if (Array.isArray(stored) && stored.length && stored.every(n => typeof n?.key === "string" && Array.isArray(n.tags))) setDemoTasks(stored);
    } catch { /* local demo */ }
    setHydrated(true);
  }, []);

  const savePlan = useCallback((next: GeneratedPlan) => {
    next = { ...next, version: 2 };
    setPlan(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // private mode — план останется только в памяти
    }
  }, []);

  function saveTasks(tasks: DemoNode[]) {
    if (plan) {
      const positions = { ...plan.positions };
      tasks.forEach((task, i) => { positions[task.id] ??= { x: 130, y: 100 + i * 130 }; });
      savePlan({ ...plan, tasks, positions });
    } else {
      setDemoTasks(tasks);
      try { localStorage.setItem("nf-findings-tasks", JSON.stringify(tasks)); } catch { /* memory only */ }
    }
  }

  const clearPlan = useCallback(() => {
    setPlan(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const columns = useMemo(
    () => (plan ? stagesToColumns(plan.stages) : demoColumns),
    [plan],
  );

  return (
    <OnboardingContext.Provider
      value={{ plan, hydrated, savePlan, clearPlan, columns, boardTasks: plan?.tasks ?? demoTasks, saveTasks }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error("useOnboarding must be used within OnboardingProvider");
  }
  return context;
}
