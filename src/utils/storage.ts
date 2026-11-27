import type {
  DiabetesPlan,
  DietPlan,
  Language,
  SavedDiabetesPlan,
  SavedDietPlan,
  SavedMealScan,
  SavedScan,
  UserProfile,
} from "../types";
import { isDiabetesPlan } from "./diabetesPlan";

const HISTORY_KEY = "labellens_history_v1";
const MEAL_HISTORY_KEY = "labellens_meal_history_v1";
const DIET_PLAN_KEY = "labellens_diet_plan_v1";
const PROFILE_KEY = "labellens_profile_v1";
const DIABETES_PLANS_KEY = "labellens_diabetes_plans_v1";
const MAX_DIABETES_PLANS = 5;
const MAX_HISTORY_ITEMS = 30;
const MAX_MEAL_ITEMS = 20;

export const DEFAULT_PROFILE: UserProfile = {
  language: "en",
  avoidList: [],
  notes: "",
};

export function loadProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      language:
        parsed.language === "bn" || parsed.language === "hi" || parsed.language === "en"
          ? parsed.language
          : "en",
      avoidList: Array.isArray(parsed.avoidList)
        ? parsed.avoidList.filter((item): item is string => typeof item === "string")
        : [],
      notes: typeof parsed.notes === "string" ? parsed.notes : "",
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function loadHistory(): SavedScan[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedScan =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.scannedAt === "string" &&
          Boolean(item.analysis)
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveHistory(scans: SavedScan[]): void {
  let trimmed = scans.slice(0, MAX_HISTORY_ITEMS);
  while (trimmed.length >= 0) {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
      return;
    } catch {
      if (trimmed.length <= 1) return;
      // Drop oldest entry if localStorage quota is tight
      trimmed = trimmed.slice(0, trimmed.length - 1);
    }
  }
}

export function loadMealHistory(): SavedMealScan[] {
  try {
    const raw = window.localStorage.getItem(MEAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedMealScan =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.scannedAt === "string" &&
          Boolean(item.analysis)
      )
      .slice(0, MAX_MEAL_ITEMS);
  } catch {
    return [];
  }
}

export function saveMealHistory(meals: SavedMealScan[]): void {
  // Never save full large images: ensure thumbnails only or empty string
  const sanitized = meals.slice(0, MAX_MEAL_ITEMS).map((m) => ({
    ...m,
    thumbnail: m.thumbnail && m.thumbnail.length < 50000 ? m.thumbnail : "",
  }));

  let trimmed = sanitized;
  while (trimmed.length >= 0) {
    try {
      window.localStorage.setItem(MEAL_HISTORY_KEY, JSON.stringify(trimmed));
      return;
    } catch {
      if (trimmed.length <= 1) return;
      trimmed = trimmed.slice(0, trimmed.length - 1);
    }
  }
}

export function loadSavedDietPlan(): SavedDietPlan | null {
  try {
    const raw = window.localStorage.getItem(DIET_PLAN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.id === "string" && parsed.plan) {
      return parsed as SavedDietPlan;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDietPlan(plan: DietPlan): SavedDietPlan {
  const record: SavedDietPlan = {
    id: `plan_${Date.now()}`,
    createdAt: new Date().toISOString(),
    plan,
  };
  try {
    window.localStorage.setItem(DIET_PLAN_KEY, JSON.stringify(record));
  } catch {
    // Ignore quota errors
  }
  return record;
}

// ---------------------------------------------------------------------------
// Diabetes-Friendly Meal Planner history
// Only the generated plan is stored. Age, diabetes type, allergies and budget
// entered in the form are never written to storage.
// ---------------------------------------------------------------------------

export function loadDiabetesPlans(): SavedDiabetesPlan[] {
  try {
    const raw = window.localStorage.getItem(DIABETES_PLANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedDiabetesPlan =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.createdAt === "string" &&
          isDiabetesPlan(item.plan)
      )
      .slice(0, MAX_DIABETES_PLANS);
  } catch {
    return [];
  }
}

function writeDiabetesPlans(plans: SavedDiabetesPlan[]): void {
  let trimmed = plans.slice(0, MAX_DIABETES_PLANS);
  while (trimmed.length > 0) {
    try {
      window.localStorage.setItem(DIABETES_PLANS_KEY, JSON.stringify(trimmed));
      return;
    } catch {
      // Drop the oldest plan if localStorage quota is tight
      trimmed = trimmed.slice(0, trimmed.length - 1);
    }
  }
  try {
    window.localStorage.removeItem(DIABETES_PLANS_KEY);
  } catch {
    // ignore
  }
}

export function saveDiabetesPlan(plan: DiabetesPlan, language: Language): SavedDiabetesPlan[] {
  const record: SavedDiabetesPlan = {
    id: `dplan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    language,
    plan,
  };
  const next = [record, ...loadDiabetesPlans()].slice(0, MAX_DIABETES_PLANS);
  writeDiabetesPlans(next);
  return next;
}

export function deleteDiabetesPlan(id: string): SavedDiabetesPlan[] {
  const next = loadDiabetesPlans().filter((p) => p.id !== id);
  writeDiabetesPlans(next);
  return next;
}
