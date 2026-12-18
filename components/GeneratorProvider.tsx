"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  Mode,
  RoadmapInput,
  SavedItem,
  TransitionInput,
} from "@/lib/types";

export type Me = {
  user: { name: string; email: string; picture: string } | null;
  quota: { used: number; limit: number; remaining: number; unlimited: boolean } | null;
  roadmapCount: number;
};

export type Status = {
  configured: boolean;
  model: string;
  label?: string;
};

const PREFERENCES = [
  "Video courses",
  "Books & long reads",
  "Hands-on projects",
  "Official docs",
  "Community / cohort",
  "A mentor's feedback",
];

export const EXAMPLES = {
  roadmap: {
    goal: "Become a hireable data analyst using Python and SQL",
    level: "some basics",
    hoursPerWeek: 8,
    durationWeeks: 12,
    background:
      "I work in retail operations and use spreadsheets daily. I did a little Python on Codecademy but never finished a project.",
    preferences: ["Hands-on projects", "Video courses"],
  } satisfies RoadmapInput,
  transition: {
    currentRole: "High-school maths teacher",
    yearsExperience: 6,
    currentSkills:
      "Lesson planning, explaining complex ideas, Excel, basic Python, assessing student work, public speaking, curriculum design, leading a small department.",
    targetRole: "Data analyst",
    targetIndustry: "EdTech or public sector",
    hoursPerWeek: 10,
    timelineMonths: 9,
    constraints:
      "Still teaching full time. Need to keep an income, so evenings and school holidays only.",
  } satisfies TransitionInput,
};

const initialRoadmap: RoadmapInput = {
  goal: "",
  level: "some basics",
  hoursPerWeek: 8,
  durationWeeks: 12,
  background: "",
  preferences: [],
};

const initialTransition: TransitionInput = {
  currentRole: "",
  yearsExperience: 2,
  currentSkills: "",
  targetRole: "",
  targetIndustry: "",
  hoursPerWeek: 10,
  timelineMonths: 9,
  constraints: "",
};

const STORAGE_KEY = "pathforge:generator";

type PersistedState = {
  mode: Mode;
  roadmapForm: RoadmapInput;
  transitionForm: TransitionInput;
  result: SavedItem | null;
  paywalled: boolean;
};

type GeneratorContextValue = {
  mode: Mode;
  setMode: (mode: Mode) => void;
  roadmapForm: RoadmapInput;
  transitionForm: TransitionInput;
  updateRoadmap: (patch: Partial<RoadmapInput>) => void;
  updateTransition: (patch: Partial<TransitionInput>) => void;
  togglePreference: (preference: string) => void;
  loading: boolean;
  startedAt: number | null;
  error: string | null;
  setError: (error: string | null) => void;
  result: SavedItem | null;
  setResult: (result: SavedItem | null) => void;
  me: Me | null;
  setMe: React.Dispatch<React.SetStateAction<Me | null>>;
  paywalled: boolean;
  setPaywalled: (paywalled: boolean) => void;
  status: Status | null;
  submit: () => Promise<void>;
  loadExample: () => void;
};

const GeneratorContext = createContext<GeneratorContextValue | null>(null);

export function GeneratorProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("roadmap");
  const [roadmapForm, setRoadmapForm] = useState<RoadmapInput>(initialRoadmap);
  const [transitionForm, setTransitionForm] =
    useState<TransitionInput>(initialTransition);
  const [loading, setLoading] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SavedItem | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [paywalled, setPaywalled] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const hydrated = useRef(false);
  const loadingRef = useRef(false);

  // Restore form/result after a full page reload (e.g. sign-in redirect).
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<PersistedState>;
        if (saved.mode === "roadmap" || saved.mode === "transition") {
          setMode(saved.mode);
        }
        if (saved.roadmapForm) {
          setRoadmapForm({ ...initialRoadmap, ...saved.roadmapForm });
        }
        if (saved.transitionForm) {
          setTransitionForm({ ...initialTransition, ...saved.transitionForm });
        }
        if (saved.result) setResult(saved.result);
        if (typeof saved.paywalled === "boolean") setPaywalled(saved.paywalled);
      }
    } catch {
      /* ignore corrupt or unavailable storage */
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      const state: PersistedState = {
        mode,
        roadmapForm,
        transitionForm,
        result,
        paywalled,
      };
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be full or disabled */
    }
  }, [mode, roadmapForm, transitionForm, result, paywalled]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/me")
      .then((response) => response.json())
      .then((data: Me) => {
        if (!cancelled) setMe(data);
      })
      .catch(() => {
        /* signed-out state simply stays unknown */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/status")
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setStatus(data);
      })
      .catch(() => {
        if (!cancelled)
          setStatus({ configured: true, model: "unknown", label: "The model" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateRoadmap = useCallback((patch: Partial<RoadmapInput>) => {
    setRoadmapForm((current) => ({ ...current, ...patch }));
  }, []);

  const updateTransition = useCallback((patch: Partial<TransitionInput>) => {
    setTransitionForm((current) => ({ ...current, ...patch }));
  }, []);

  const togglePreference = useCallback((preference: string) => {
    setRoadmapForm((current) => ({
      ...current,
      preferences: current.preferences.includes(preference)
        ? current.preferences.filter((item) => item !== preference)
        : [...current.preferences, preference],
    }));
  }, []);

  const submit = useCallback(async () => {
    if (loadingRef.current) return;

    if (mode === "roadmap" && roadmapForm.goal.trim().length < 3) {
      setError("Tell us the goal you are working towards first.");
      return;
    }
    if (mode === "transition") {
      if (
        transitionForm.currentRole.trim().length < 2 ||
        transitionForm.targetRole.trim().length < 2
      ) {
        setError(
          "Add both your current role and the role you want to move into.",
        );
        return;
      }
      if (transitionForm.currentSkills.trim().length < 3) {
        setError(
          "List at least a few of your current skills so we can map what carries over.",
        );
        return;
      }
    }

    setError(null);
    setPaywalled(false);
    setLoading(true);
    setStartedAt(Date.now());
    setResult(null);
    loadingRef.current = true;

    try {
      const endpoint = mode === "roadmap" ? "/api/roadmap" : "/api/transition";
      const payload = mode === "roadmap" ? roadmapForm : transitionForm;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data?.code === "PAYMENT_REQUIRED") {
          setPaywalled(true);
          return;
        }
        if (data?.code === "UNAUTHORIZED") {
          setMe((current) =>
            current
              ? { ...current, user: null }
              : { user: null, quota: null, roadmapCount: 0 },
          );
        }
        setError(data?.error ?? "Something went wrong. Please try again.");
        return;
      }

      const item = data.item as SavedItem;
      setResult(item);
      if (data.quota) {
        setMe((current) =>
          current ? { ...current, quota: data.quota } : current,
        );
      }
    } catch {
      setError(
        "Could not reach the server. Check your connection and try again.",
      );
    } finally {
      loadingRef.current = false;
      setLoading(false);
      setStartedAt(null);
    }
  }, [mode, roadmapForm, transitionForm]);

  const loadExample = useCallback(() => {
    if (mode === "roadmap") setRoadmapForm(EXAMPLES.roadmap);
    else setTransitionForm(EXAMPLES.transition);
    setError(null);
  }, [mode]);

  return (
    <GeneratorContext.Provider
      value={{
        mode,
        setMode,
        roadmapForm,
        transitionForm,
        updateRoadmap,
        updateTransition,
        togglePreference,
        loading,
        startedAt,
        error,
        setError,
        result,
        setResult,
        me,
        setMe,
        paywalled,
        setPaywalled,
        status,
        submit,
        loadExample,
      }}
    >
      {children}
    </GeneratorContext.Provider>
  );
}

export function useGenerator() {
  const context = useContext(GeneratorContext);
  if (!context) {
    throw new Error("useGenerator must be used inside GeneratorProvider");
  }
  return context;
}

export { PREFERENCES };
