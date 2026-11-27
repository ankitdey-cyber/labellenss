export type Language = "en" | "bn" | "hi";

export type ProductCategory = "food" | "cosmetic" | "other";

export type ConcernLevel = "none" | "low" | "medium" | "high";

export type AlertSeverity = "low" | "medium" | "high";

export type TabId = "scan" | "nutrition" | "compare" | "history" | "profile";

export interface NutritionRange {
  min: number;
  max: number;
  average: number;
}

export interface MealNutrition {
  calories: NutritionRange;
  proteinGrams: NutritionRange;
  carbsGrams: NutritionRange;
  fatGrams: NutritionRange;
  fiberGrams?: NutritionRange;
}

export interface DietarySuitability {
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  isDairyFree: boolean;
}

export interface MealAnalysis {
  dishName: string;
  cookingStyle: string;
  servingSizeDescription: string;
  nutrition: MealNutrition;
  visibleIngredients: string[];
  hiddenIngredientsAssumptions: string[];
  dietarySuitability: DietarySuitability;
  healthScore: number;
  healthHighlights: string[];
  watchOuts?: string[];
  uncertaintyDisclaimer: string;
}

export interface SavedMealScan {
  id: string;
  scannedAt: string;
  thumbnail: string;
  language: Language;
  analysis: MealAnalysis;
}

export type DietGoal = "weight_loss" | "weight_maintenance" | "muscle_gain" | "balanced_eating";
export type DietType = "vegetarian" | "non_vegetarian" | "vegan" | "eggetarian";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type BudgetLevel = "budget" | "moderate" | "premium";
export type RegionalPreference = "bengali" | "north_indian" | "south_indian" | "pan_indian" | "mediterranean" | "global";

export interface DietPlannerInput {
  goal: DietGoal;
  age: number;
  activityLevel: ActivityLevel;
  dietType: DietType;
  allergies: string[];
  avoidList: string[];
  budget: BudgetLevel;
  regionalPreference: RegionalPreference;
  targetCalories?: number;
  notes?: string;
  language: Language;
}

export interface MealItem {
  dish: string;
  portion: string;
  estimatedCalories: number;
  proteinGrams?: number;
  alternative: string;
}

export interface DayMeals {
  breakfast: MealItem;
  lunch: MealItem;
  snacks: MealItem;
  dinner: MealItem;
}

export interface DietDayPlan {
  dayNumber: number;
  dayName: string;
  dailyTip?: string;
  meals: DayMeals;
}

export interface GroceryCategory {
  category: string;
  items: string[];
}

export interface DietPlan {
  planTitle: string;
  overview: string;
  dailyTargetSummary: {
    targetCalories: number;
    proteinGrams: number;
    carbsGrams: number;
    fatGrams: number;
  };
  days: DietDayPlan[];
  groceryList: GroceryCategory[];
  generalGuidelines: string[];
  medicalDisclaimer: string;
}

export interface SavedDietPlan {
  id: string;
  createdAt: string;
  plan: DietPlan;
}

// ---------------------------------------------------------------------------
// Diabetes-Friendly Meal Planner
// ---------------------------------------------------------------------------

export type DiabetesType = "type1" | "type2" | "gestational" | "unspecified";
export type DiabetesDietType = "vegetarian" | "non_vegetarian";
export type DiabetesRegion = "bengali" | "north_indian" | "south_indian" | "pan_indian";
export type DiabetesActivityLevel = "sedentary" | "light" | "moderate" | "active";
export type DiabetesMealSlot = "breakfast" | "lunch" | "eveningSnack" | "dinner";

export const DIABETES_MEAL_SLOTS: DiabetesMealSlot[] = [
  "breakfast",
  "lunch",
  "eveningSnack",
  "dinner",
];

/** Carbohydrate targets given by the user's own doctor or dietitian. Never invented by the app. */
export interface DiabetesCarbTargets {
  dailyGrams?: number;
  perMeal?: Partial<Record<DiabetesMealSlot, number>>;
}

export interface DiabetesPlannerInput {
  diabetesType: DiabetesType;
  age: number;
  activityLevel: DiabetesActivityLevel;
  dietType: DiabetesDietType;
  allergies: string[];
  avoidList: string[];
  regionalPreference: DiabetesRegion;
  dailyBudgetInr: number;
  carbTargets?: DiabetesCarbTargets;
  language: Language;
}

export interface DiabetesMeal {
  dish: string;
  servingSize: string;
  carbsGrams: number;
  calories: number;
  proteinGrams: number;
  fatGrams: number;
  fibreGrams: number;
  /** null when added sugar cannot be estimated */
  addedSugarGrams: number | null;
  addedSugarNote: string;
  healthierAlternative: string;
  portionTip: string;
}

export interface DiabetesDayTotals {
  carbsGrams: number;
  calories: number;
  proteinGrams: number;
  fatGrams: number;
  fibreGrams: number;
  /** null if any meal's added sugar was unknown */
  addedSugarGrams: number | null;
}

export interface DiabetesDay {
  dayNumber: number;
  dayName: string;
  dailyTip: string;
  meals: Record<DiabetesMealSlot, DiabetesMeal>;
  /** Computed on the server by summing the meals, not taken from the model. */
  totals: DiabetesDayTotals;
}

export interface DiabetesCarbTargetCheck {
  dailyTargetGrams: number | null;
  perMealTargets: Partial<Record<DiabetesMealSlot, number>>;
  tolerancePercent: number;
  /** Days whose estimated total is within tolerance of the daily target (null if no daily target) */
  daysWithinDailyTarget: number | null;
}

export interface DiabetesPlan {
  planTitle: string;
  overview: string;
  days: DiabetesDay[];
  generalGuidelines: string[];
  /** Only present when the user entered a clinician-provided target */
  carbTargetCheck: DiabetesCarbTargetCheck | null;
  /** True for Type 1, gestational diabetes, or users under 18 */
  supervisionAdvised: boolean;
  /** Kind of supervision banner to show; the diabetes type itself is not stored */
  supervisionReason: "type1" | "gestational" | "minor" | null;
  /** Number of AI-written sentences removed by the server's safety filter */
  removedUnsafeItems: number;
}

/** Saved locally. Deliberately excludes age, diabetes type, allergies and budget. */
export interface SavedDiabetesPlan {
  id: string;
  createdAt: string;
  language: Language;
  plan: DiabetesPlan;
}

export interface NutritionItem {
  name: string;
  amount: string;
}

export interface ExtractedLabelData {
  ingredients: string[];
  nutrition: NutritionItem[];
  allergens: string[];
  warnings: string[];
  manufacturer: string;
  servingSize: string;
}

export interface IngredientInsight {
  name: string;
  purpose: string;
  explanation: string;
  concern: ConcernLevel;
}

export interface PersonalAlert {
  ingredient: string;
  reason: string;
  severity: AlertSeverity;
}

export interface LabelAnalysis {
  productName: string;
  brand: string;
  category: ProductCategory;
  summary: string;
  extracted: ExtractedLabelData;
  ingredientInsights: IngredientInsight[];
  nutritionNotes: string[];
  personalAlerts: PersonalAlert[];
  labelReadability: string;
}

export interface SavedScan {
  id: string;
  scannedAt: string;
  thumbnail: string;
  language: Language;
  analysis: LabelAnalysis;
}

export interface UserProfile {
  language: Language;
  avoidList: string[];
  notes: string;
}

export interface CompareDifference {
  title: string;
  detail: string;
}

export interface CompareResult {
  summary: string;
  differences: CompareDifference[];
}
