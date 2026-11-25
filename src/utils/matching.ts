import type { LabelAnalysis, NutritionItem } from "../types";

export interface ExactAvoidMatch {
  avoidTerm: string;
  matchedText: string;
  source: "ingredient" | "allergen";
}

export function matchesAvoidList(text: string, avoidList: string[]): string | null {
  const lower = text.toLowerCase();
  for (const rawTerm of avoidList) {
    const term = rawTerm.trim().toLowerCase();
    if (!term) continue;
    if (lower.includes(term)) {
      return rawTerm.trim();
    }
  }
  return null;
}

export function findExactAvoidMatches(
  analysis: LabelAnalysis,
  avoidList: string[]
): ExactAvoidMatch[] {
  const matches: ExactAvoidMatch[] = [];
  const seen = new Set<string>();

  for (const ingredient of analysis.extracted.ingredients) {
    const hit = matchesAvoidList(ingredient, avoidList);
    if (hit) {
      const key = `ing:${hit.toLowerCase()}:${ingredient.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        matches.push({
          avoidTerm: hit,
          matchedText: ingredient,
          source: "ingredient",
        });
      }
    }
  }

  for (const allergen of analysis.extracted.allergens) {
    const hit = matchesAvoidList(allergen, avoidList);
    if (hit) {
      const key = `all:${hit.toLowerCase()}:${allergen.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        matches.push({
          avoidTerm: hit,
          matchedText: allergen,
          source: "allergen",
        });
      }
    }
  }

  return matches;
}

export function countTotalAlerts(analysis: LabelAnalysis, avoidList: string[]): number {
  const exact = findExactAvoidMatches(analysis, avoidList);
  const aiAlerts = analysis.personalAlerts ?? [];
  return exact.length + aiAlerts.length;
}

// --- Comparison helpers ---

const NUTRIENT_ALIASES: Record<string, string> = {
  calories: "energy",
  kcal: "energy",
  "energy value": "energy",
  "total fat": "fat",
  fats: "fat",
  "total fats": "fat",
  "saturated fat": "saturated fat",
  "saturated fatty acids": "saturated fat",
  "trans fat": "trans fat",
  "trans fatty acids": "trans fat",
  carbs: "carbohydrate",
  carbohydrates: "carbohydrate",
  "total carbohydrate": "carbohydrate",
  "total carbohydrates": "carbohydrate",
  sugars: "sugar",
  "total sugar": "sugar",
  "total sugars": "sugar",
  "added sugars": "added sugar",
  proteins: "protein",
  "dietary fiber": "dietary fibre",
  fiber: "dietary fibre",
  fibre: "dietary fibre",
  salt: "sodium",
};

function normalizeNutrientKey(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return NUTRIENT_ALIASES[cleaned] ?? cleaned;
}

/**
 * Parse a nutrient amount into a comparable numeric value.
 * Converts mg -> g and mcg -> g when comparing mass units,
 * and kJ -> kcal when comparing energy.
 */
function parseComparableNumber(amount: string): { value: number; kind: string } | null {
  const match = amount.replace(/,/g, ".").match(/(\d+(?:\.\d+)?)\s*([a-zA-Zµμ%]*)/);
  if (!match) return null;
  const num = Number.parseFloat(match[1]);
  if (Number.isNaN(num)) return null;
  const unit = (match[2] ?? "").toLowerCase();

  if (unit === "kcal" || unit === "cal") return { value: num, kind: "energy" };
  if (unit === "kj") return { value: num / 4.184, kind: "energy" };
  if (unit === "g" || unit === "gm" || unit === "gms") return { value: num, kind: "mass" };
  if (unit === "mg") return { value: num / 1000, kind: "mass" };
  if (unit === "mcg" || unit === "ug" || unit === "µg" || unit === "μg") {
    return { value: num / 1_000_000, kind: "mass" };
  }
  return { value: num, kind: unit || "plain" };
}

export interface ComparedNutritionRow {
  key: string;
  label: string;
  amountA: string | null;
  amountB: string | null;
  higher: "A" | "B" | "tie" | null;
}

export function buildNutritionComparison(
  nutritionA: NutritionItem[],
  nutritionB: NutritionItem[]
): ComparedNutritionRow[] {
  const rowsMap = new Map<string, ComparedNutritionRow>();

  for (const item of nutritionA) {
    if (!item.name?.trim()) continue;
    const key = normalizeNutrientKey(item.name);
    if (!key) continue;
    if (!rowsMap.has(key)) {
      rowsMap.set(key, {
        key,
        label: item.name.trim(),
        amountA: item.amount.trim(),
        amountB: null,
        higher: null,
      });
    }
  }

  for (const item of nutritionB) {
    if (!item.name?.trim()) continue;
    const key = normalizeNutrientKey(item.name);
    if (!key) continue;
    const existing = rowsMap.get(key);
    if (existing) {
      if (!existing.amountB) {
        existing.amountB = item.amount.trim();
      }
    } else {
      rowsMap.set(key, {
        key,
        label: item.name.trim(),
        amountA: null,
        amountB: item.amount.trim(),
        higher: null,
      });
    }
  }

  const rows = Array.from(rowsMap.values());
  for (const row of rows) {
    if (row.amountA && row.amountB) {
      const a = parseComparableNumber(row.amountA);
      const b = parseComparableNumber(row.amountB);
      if (a && b && (a.kind === b.kind || a.kind === "plain" || b.kind === "plain")) {
        if (Math.abs(a.value - b.value) < 1e-6) {
          row.higher = "tie";
        } else {
          row.higher = a.value > b.value ? "A" : "B";
        }
      }
    }
  }

  // Put matched rows (present in both) first, then single-side rows
  rows.sort((x, y) => {
    const xBoth = x.amountA && x.amountB ? 0 : 1;
    const yBoth = y.amountA && y.amountB ? 0 : 1;
    return xBoth - yBoth;
  });

  return rows;
}

function normalizeIngredientKey(ing: string): string {
  return ing
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/\d+(?:\.\d+)?%/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface IngredientComparison {
  common: string[];
  onlyInA: string[];
  onlyInB: string[];
}

export function compareIngredients(
  ingredientsA: string[],
  ingredientsB: string[]
): IngredientComparison {
  const mapA = new Map<string, string>();
  const mapB = new Map<string, string>();

  for (const item of ingredientsA) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = normalizeIngredientKey(trimmed) || trimmed.toLowerCase();
    if (!mapA.has(key)) mapA.set(key, trimmed);
  }

  for (const item of ingredientsB) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = normalizeIngredientKey(trimmed) || trimmed.toLowerCase();
    if (!mapB.has(key)) mapB.set(key, trimmed);
  }

  const common: string[] = [];
  const onlyInA: string[] = [];
  const onlyInB: string[] = [];

  for (const [key, display] of mapA.entries()) {
    if (mapB.has(key)) {
      common.push(display);
    } else {
      onlyInA.push(display);
    }
  }

  for (const [key, display] of mapB.entries()) {
    if (!mapA.has(key)) {
      onlyInB.push(display);
    }
  }

  return { common, onlyInA, onlyInB };
}

export function formatShortDate(isoString: string, lang: "en" | "bn" | "hi"): string {
  try {
    const date = new Date(isoString);
    const locale = lang === "bn" ? "bn-IN" : lang === "hi" ? "hi-IN" : "en-GB";
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return isoString.slice(0, 10);
  }
}
