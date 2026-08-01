import { useCallback, useEffect, useState } from "react";

/* ---------------- density ---------------- */
const DENSITY_KEY = "nova.density";
export type Density = "comfortable" | "compact";

function applyDensity(d: Density) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset["density"] = d;
}

export function useDensity() {
  const [density, setDensityState] = useState<Density>("comfortable");

  useEffect(() => {
    const stored = (localStorage.getItem(DENSITY_KEY) as Density | null) ?? "comfortable";
    setDensityState(stored);
    applyDensity(stored);
  }, []);

  const setDensity = useCallback((d: Density) => {
    setDensityState(d);
    localStorage.setItem(DENSITY_KEY, d);
    applyDensity(d);
  }, []);

  return { density, setDensity };
}

/* ---------------- dashboard layout ---------------- */
export const DASHBOARD_SECTIONS = [
  { key: "indices", label: "Index Strip" },
  { key: "chart", label: "NIFTY Chart" },
  { key: "pulse", label: "AI Market Pulse" },
  { key: "movers", label: "Movers & Breadth" },
  { key: "sectors", label: "Sector Heatmap" },
  { key: "news", label: "Live News" },
  { key: "calendars", label: "Corporate / Econ / SEBI" },
] as const;

export type SectionKey = (typeof DASHBOARD_SECTIONS)[number]["key"];
const LAYOUT_KEY = "nova.dashboard.sections";

const ALL_ON = Object.fromEntries(DASHBOARD_SECTIONS.map((s) => [s.key, true])) as Record<SectionKey, boolean>;

export function useDashboardLayout() {
  const [visible, setVisible] = useState<Record<SectionKey, boolean>>(ALL_ON);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LAYOUT_KEY);
      if (raw) setVisible({ ...ALL_ON, ...(JSON.parse(raw) as Record<SectionKey, boolean>) });
    } catch { /* ignore */ }
    setReady(true);
  }, []);

  const toggle = useCallback((k: SectionKey) => {
    setVisible((prev) => {
      const next = { ...prev, [k]: !prev[k] };
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setVisible(ALL_ON);
    localStorage.removeItem(LAYOUT_KEY);
  }, []);

  return { visible, toggle, reset, ready };
}

/* ---------------- onboarding ---------------- */
export type OnboardStep = "search" | "watchlist" | "alert";
const ONBOARD_KEY = "nova.onboarding";

type OnboardState = { done: Record<OnboardStep, boolean>; dismissed: boolean };
const EMPTY: OnboardState = { done: { search: false, watchlist: false, alert: false }, dismissed: false };

export function markOnboardingStep(step: OnboardStep) {
  if (typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(ONBOARD_KEY);
    const state: OnboardState = raw ? { ...EMPTY, ...JSON.parse(raw) } : { ...EMPTY, done: { ...EMPTY.done } };
    state.done = { ...state.done, [step]: true };
    localStorage.setItem(ONBOARD_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event("nova-onboarding"));
  } catch { /* ignore */ }
}

export function useOnboarding() {
  const [state, setState] = useState<OnboardState>(EMPTY);
  const [ready, setReady] = useState(false);

  const load = useCallback(() => {
    try {
      const raw = localStorage.getItem(ONBOARD_KEY);
      setState(raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY);
    } catch { setState(EMPTY); }
  }, []);

  useEffect(() => {
    load();
    setReady(true);
    const h = () => load();
    window.addEventListener("nova-onboarding", h);
    return () => window.removeEventListener("nova-onboarding", h);
  }, [load]);

  const dismiss = useCallback(() => {
    setState((prev) => {
      const next = { ...prev, dismissed: true };
      localStorage.setItem(ONBOARD_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { ...state, ready, dismiss };
}
