/**
 * Input sanitising and response validation for the Diabetes-Friendly Meal Planner.
 *
 * Shared by the server (which validates every Gemini response before returning it)
 * and the client (which re-checks plans loaded from localStorage).
 * Imports use explicit .ts extensions so `node server.ts` can load this file directly.
 */
import { DIABETES_MEAL_SLOTS } from "../types.ts";
import type {
  DiabetesActivityLevel,
  DiabetesCarbTargets,
  DiabetesDay,
  DiabetesDayTotals,
  DiabetesDietType,
  DiabetesMeal,
  DiabetesMealSlot,
  DiabetesPlan,
  DiabetesPlannerInput,
  DiabetesRegion,
  DiabetesType,
  Language,
} from "../types.ts";

export const CARB_TARGET_TOLERANCE_PERCENT = 10;

const DIABETES_TYPES: DiabetesType[] = ["type1", "type2", "gestational", "unspecified"];
const DIET_TYPES: DiabetesDietType[] = ["vegetarian", "non_vegetarian"];
const REGIONS: DiabetesRegion[] = ["bengali", "north_indian", "south_indian", "pan_indian"];
const ACTIVITY: DiabetesActivityLevel[] = ["sedentary", "light", "moderate", "active"];
const LANGUAGES: Language[] = ["en", "bn", "hi"];

export class DiabetesInputError extends Error {}
export class DiabetesPlanValidationError extends Error {}

function pick<T extends string>(value: unknown, allowed: T[], field: string): T {
  if (typeof value === "string" && (allowed as string[]).includes(value)) return value as T;
  throw new DiabetesInputError(`Invalid ${field}.`);
}

function numberInRange(value: unknown, min: number, max: number, field: string): number {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < min || n > max) {
    throw new DiabetesInputError(`${field} must be between ${min} and ${max}.`);
  }
  return Math.round(n);
}

function optionalNumberInRange(value: unknown, min: number, max: number, field: string): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return numberInRange(value, min, max, field);
}

function cleanStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim().slice(0, 60);
    if (trimmed && !out.includes(trimmed)) out.push(trimmed);
    if (out.length >= 30) break;
  }
  return out;
}

/** Validates and normalises the request body. Throws DiabetesInputError with a user-facing message. */
export function sanitizeDiabetesInput(body: unknown): DiabetesPlannerInput {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;

  let carbTargets: DiabetesCarbTargets | undefined;
  const rawTargets = (b.carbTargets && typeof b.carbTargets === "object" ? b.carbTargets : {}) as Record<
    string,
    unknown
  >;
  const dailyGrams = optionalNumberInRange(rawTargets.dailyGrams, 20, 500, "Daily carbohydrate target");
  const rawPerMeal = (rawTargets.perMeal && typeof rawTargets.perMeal === "object" ? rawTargets.perMeal : {}) as Record<
    string,
    unknown
  >;
  const perMeal: Partial<Record<DiabetesMealSlot, number>> = {};
  for (const slot of DIABETES_MEAL_SLOTS) {
    const v = optionalNumberInRange(rawPerMeal[slot], 5, 200, "Meal carbohydrate target");
    if (v !== undefined) perMeal[slot] = v;
  }
  if (dailyGrams !== undefined || Object.keys(perMeal).length > 0) {
    carbTargets = {};
    if (dailyGrams !== undefined) carbTargets.dailyGrams = dailyGrams;
    if (Object.keys(perMeal).length > 0) carbTargets.perMeal = perMeal;
  }

  return {
    diabetesType: pick(b.diabetesType, DIABETES_TYPES, "diabetes type"),
    age: numberInRange(b.age, 5, 110, "Age"),
    activityLevel: pick(b.activityLevel, ACTIVITY, "activity level"),
    dietType: pick(b.dietType, DIET_TYPES, "diet preference"),
    allergies: cleanStringList(b.allergies),
    avoidList: cleanStringList(b.avoidList),
    regionalPreference: pick(b.regionalPreference, REGIONS, "regional preference"),
    dailyBudgetInr: numberInRange(b.dailyBudgetInr, 50, 10000, "Daily food budget (₹)"),
    carbTargets,
    language: typeof b.language === "string" && (LANGUAGES as string[]).includes(b.language)
      ? (b.language as Language)
      : "en",
  };
}

// ---------------------------------------------------------------------------
// Safety filter
// ---------------------------------------------------------------------------

/** Medication, insulin or dosing language. The planner must never give treatment advice. */
const MEDICATION_PATTERN =
  /\b(insulin|metformin|glimepiride|gliclazide|glipizide|sitagliptin|vildagliptin|dapagliflozin|empagliflozin|pioglitazone|semaglutide|liraglutide|acarbose|medication|medicine|medicines|tablets?|dose|doses|dosage|bolus|basal|units? of)\b|इंसुलिन|इन्सुलिन|दवा|दवाई|खुराक|ইনসুলিন|ওষুধ|ঔষধ|ডোজ/i;

/** Claims that food will control, lower or cure blood glucose or diabetes. */
const GLUCOSE_PROMISE_PATTERN =
  /\b(control|controls|controlling|lower|lowers|lowering|reduce|reduces|reducing|reverse|reverses|reversing|cure|cures|curing|regulate|regulates|regulating|stabili[sz]e|stabili[sz]es|normali[sz]e|normali[sz]es|manage|manages|keeps?|prevent|prevents)\b[^.!?\n]{0,50}\b(blood[- ]?(sugar|glucose)|glucose|sugar levels?|sugar spikes?|spikes?|hba1c|a1c|diabetes)\b|\b(diabetes|blood[- ]?sugar)[- ]?(control|controlling|reversal|cure)\b|\b(anti[- ]?diabetic|cures? diabetes)\b|मधुमेह (ठीक|नियंत्रित)|शुगर (कंट्रोल|नियंत्रित|कम कर)|ডায়াবেটিস (নিয়ন্ত্রণ|সারায়|নিরাময়)|সুগার (নিয়ন্ত্রণ|কমায়|কমাবে)/i;

export function isUnsafeText(text: string): boolean {
  return MEDICATION_PATTERN.test(text) || GLUCOSE_PROMISE_PATTERN.test(text);
}

// ---------------------------------------------------------------------------
// Response validation
// ---------------------------------------------------------------------------

function reqString(obj: Record<string, unknown>, key: string, where: string, maxLen = 400): string {
  const v = obj[key];
  if (typeof v !== "string" || !v.trim()) {
    throw new DiabetesPlanValidationError(`Missing ${key} in ${where}.`);
  }
  return v.trim().slice(0, maxLen);
}

function optString(obj: Record<string, unknown>, key: string, maxLen = 400): string {
  const v = obj[key];
  return typeof v === "string" ? v.trim().slice(0, maxLen) : "";
}

function reqNumber(obj: Record<string, unknown>, key: string, where: string, min: number, max: number): number {
  const v = obj[key];
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) {
    throw new DiabetesPlanValidationError(`Implausible or missing ${key} in ${where}.`);
  }
  return Math.round(v);
}

function asObject(v: unknown, where: string): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) {
    throw new DiabetesPlanValidationError(`Missing ${where}.`);
  }
  return v as Record<string, unknown>;
}

interface SafetyCounter {
  removed: number;
}

/** Returns the text, or "" if it contains medication or glucose-control claims. */
function safeOptional(text: string, counter: SafetyCounter): string {
  if (text && isUnsafeText(text)) {
    counter.removed++;
    return "";
  }
  return text;
}

function validateMeal(raw: unknown, where: string, counter: SafetyCounter): DiabetesMeal {
  const m = asObject(raw, where);
  const dish = reqString(m, "dish", where, 160);
  const servingSize = reqString(m, "servingSize", where, 200);
  if (isUnsafeText(dish) || isUnsafeText(servingSize)) {
    throw new DiabetesPlanValidationError(`Unsafe content in ${where}.`);
  }
  const sugar = m.addedSugarGrams;
  let addedSugarGrams: number | null = null;
  // The model sends -1 (or omits the value) when added sugar cannot be estimated.
  if (typeof sugar === "number" && Number.isFinite(sugar) && sugar >= 0) {
    if (sugar > 100) {
      throw new DiabetesPlanValidationError(`Implausible addedSugarGrams in ${where}.`);
    }
    addedSugarGrams = Math.round(sugar);
  }
  return {
    dish,
    servingSize,
    carbsGrams: reqNumber(m, "carbsGrams", where, 0, 200),
    calories: reqNumber(m, "calories", where, 10, 2000),
    proteinGrams: reqNumber(m, "proteinGrams", where, 0, 150),
    fatGrams: reqNumber(m, "fatGrams", where, 0, 150),
    fibreGrams: reqNumber(m, "fibreGrams", where, 0, 60),
    addedSugarGrams,
    addedSugarNote: safeOptional(optString(m, "addedSugarNote", 200), counter),
    healthierAlternative: safeOptional(optString(m, "healthierAlternative", 240), counter),
    portionTip: safeOptional(optString(m, "portionTip", 240), counter),
  };
}

export function computeDayTotals(meals: Record<DiabetesMealSlot, DiabetesMeal>): DiabetesDayTotals {
  const list = DIABETES_MEAL_SLOTS.map((s) => meals[s]);
  const sum = (f: (m: DiabetesMeal) => number) => list.reduce((acc, m) => acc + f(m), 0);
  const sugarKnown = list.every((m) => m.addedSugarGrams !== null);
  return {
    carbsGrams: sum((m) => m.carbsGrams),
    calories: sum((m) => m.calories),
    proteinGrams: sum((m) => m.proteinGrams),
    fatGrams: sum((m) => m.fatGrams),
    fibreGrams: sum((m) => m.fibreGrams),
    addedSugarGrams: sugarKnown ? sum((m) => m.addedSugarGrams ?? 0) : null,
  };
}

export function supervisionFor(input: Pick<DiabetesPlannerInput, "diabetesType" | "age">): DiabetesPlan["supervisionReason"] {
  if (input.diabetesType === "type1") return "type1";
  if (input.diabetesType === "gestational") return "gestational";
  if (input.age < 18) return "minor";
  return null;
}

/**
 * Validates a raw Gemini response and builds the final plan.
 * Totals and target checks are computed here, never trusted from the model.
 */
export function validateDiabetesPlan(raw: unknown, input: DiabetesPlannerInput): DiabetesPlan {
  const root = asObject(raw, "plan");
  const counter: SafetyCounter = { removed: 0 };

  const rawDays = root.days;
  if (!Array.isArray(rawDays) || rawDays.length !== 7) {
    throw new DiabetesPlanValidationError("The plan must contain exactly 7 days.");
  }

  const days: DiabetesDay[] = rawDays.map((rd, idx) => {
    const where = `day ${idx + 1}`;
    const d = asObject(rd, where);
    const rawMeals = asObject(d.meals, `${where} meals`);
    const meals = {} as Record<DiabetesMealSlot, DiabetesMeal>;
    for (const slot of DIABETES_MEAL_SLOTS) {
      meals[slot] = validateMeal(rawMeals[slot], `${where} ${slot}`, counter);
    }
    return {
      dayNumber: idx + 1,
      dayName: optString(d, "dayName", 60) || `Day ${idx + 1}`,
      dailyTip: safeOptional(optString(d, "dailyTip", 300), counter),
      meals,
      totals: computeDayTotals(meals),
    };
  });

  const guidelines = Array.isArray(root.generalGuidelines)
    ? root.generalGuidelines
        .filter((g): g is string => typeof g === "string" && g.trim().length > 0)
        .map((g) => g.trim().slice(0, 300))
    : [];
  const safeGuidelines = guidelines.filter((g) => {
    if (isUnsafeText(g)) {
      counter.removed++;
      return false;
    }
    return true;
  });

  let planTitle = reqString(root, "planTitle", "plan", 120);
  if (isUnsafeText(planTitle)) {
    counter.removed++;
    planTitle = "";
  }
  const overview = safeOptional(optString(root, "overview", 600), counter);

  let carbTargetCheck: DiabetesPlan["carbTargetCheck"] = null;
  if (input.carbTargets) {
    const daily = input.carbTargets.dailyGrams ?? null;
    const tol = CARB_TARGET_TOLERANCE_PERCENT / 100;
    carbTargetCheck = {
      dailyTargetGrams: daily,
      perMealTargets: { ...(input.carbTargets.perMeal ?? {}) },
      tolerancePercent: CARB_TARGET_TOLERANCE_PERCENT,
      daysWithinDailyTarget:
        daily === null
          ? null
          : days.filter((d) => Math.abs(d.totals.carbsGrams - daily) <= daily * tol).length,
    };
  }

  const supervisionReason = supervisionFor(input);

  return {
    planTitle,
    overview,
    days,
    generalGuidelines: safeGuidelines,
    carbTargetCheck,
    supervisionAdvised: supervisionReason !== null,
    supervisionReason,
    removedUnsafeItems: counter.removed,
  };
}

/** Loose structural check for plans read back from localStorage. */
export function isDiabetesPlan(value: unknown): value is DiabetesPlan {
  if (!value || typeof value !== "object") return false;
  const p = value as Partial<DiabetesPlan>;
  return (
    typeof p.planTitle === "string" &&
    Array.isArray(p.days) &&
    p.days.length === 7 &&
    p.days.every(
      (d) =>
        d &&
        typeof d === "object" &&
        d.meals &&
        d.totals &&
        DIABETES_MEAL_SLOTS.every((s) => d.meals[s] && typeof d.meals[s].carbsGrams === "number")
    ) &&
    Array.isArray(p.generalGuidelines)
  );
}
