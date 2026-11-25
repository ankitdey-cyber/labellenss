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
