import React, { useState, useId } from "react";
import type {
  ActivityLevel,
  BudgetLevel,
  DietGoal,
  DietPlan,
  DietType,
  RegionalPreference,
  SavedDietPlan,
  UserProfile,
} from "../types";
import { saveDietPlan, loadSavedDietPlan } from "../utils/storage";

interface DietPlannerProps {
  profile: UserProfile;
}

const GOALS: { id: DietGoal; label: string; desc: string }[] = [
  { id: "weight_loss", label: "Weight Loss", desc: "Mindful deficit with steady satiety" },
  { id: "weight_maintenance", label: "Maintain Weight", desc: "Energy balance & vitality" },
  { id: "muscle_gain", label: "Muscle Gain", desc: "Higher protein & surplus support" },
  { id: "balanced_eating", label: "Balanced Living", desc: "Whole foods & gut health" },
];

const DIET_TYPES: { id: DietType; label: string }[] = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "non_vegetarian", label: "Non-Vegetarian" },
  { id: "eggetarian", label: "Eggetarian" },
  { id: "vegan", label: "Vegan" },
];

const REGIONAL_PREFERENCES: { id: RegionalPreference; label: string }[] = [
  { id: "bengali", label: "Bengali Cuisine (মাছ-ভাত, ডাল, সবজি)" },
  { id: "north_indian", label: "North Indian (Roti, Sabzi, Dal, Paneer)" },
  { id: "south_indian", label: "South Indian (Idli, Dosa, Sambhar, Rice)" },
  { id: "pan_indian", label: "Pan-Indian Variety" },
  { id: "mediterranean", label: "Mediterranean" },
  { id: "global", label: "Global / Western" },
];

const ACTIVITY_LEVELS: { id: ActivityLevel; label: string }[] = [
  { id: "sedentary", label: "Sedentary (Desk job / minimal exercise)" },
  { id: "light", label: "Lightly Active (1–2 days/wk light movement)" },
  { id: "moderate", label: "Moderately Active (3–5 days/wk workouts)" },
  { id: "active", label: "Very Active (6–7 days/wk intense training)" },
];

const BUDGET_TIERS: { id: BudgetLevel; label: string }[] = [
  { id: "budget", label: "Budget-Friendly (Staples, local produce)" },
  { id: "moderate", label: "Moderate (Standard groceries)" },
  { id: "premium", label: "Flexible (Organic / specialty foods)" },
];

export const DietPlanner: React.FC<DietPlannerProps> = ({ profile }) => {
  const [goal, setGoal] = useState<DietGoal>("weight_loss");
  const [dietType, setDietType] = useState<DietType>("non_vegetarian");
  const [regionalPreference, setRegionalPreference] = useState<RegionalPreference>("bengali");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("moderate");
  const [budget, setBudget] = useState<BudgetLevel>("moderate");
  const [age, setAge] = useState<number>(28);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [newAllergy, setNewAllergy] = useState("");
  const [customCalories, setCustomCalories] = useState<string>("");
  const [additionalNotes, setAdditionalNotes] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<DietPlan | null>(null);
  const [savedPlan, setSavedPlan] = useState<SavedDietPlan | null>(() => loadSavedDietPlan());
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [checkedGroceries, setCheckedGroceries] = useState<Record<string, boolean>>({});

  const ageInputId = useId();
  const calorieInputId = useId();
  const notesInputId = useId();
  const allergyInputId = useId();

  const handleAddAllergy = () => {
    const trimmed = newAllergy.trim();
    if (trimmed && !allergies.includes(trimmed)) {
      setAllergies([...allergies, trimmed]);
      setNewAllergy("");
    }
  };

  const handleRemoveAllergy = (item: string) => {
    setAllergies(allergies.filter((a) => a !== item));
  };

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    setError(null);

    const mergedAvoidList = Array.from(new Set([...profile.avoidList, ...allergies]));

    try {
      const res = await fetch("/api/generate-diet-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal,
          age,
          activityLevel,
          dietType,
          allergies,
          avoidList: mergedAvoidList,
          budget,
          regionalPreference,
          targetCalories: customCalories ? Number(customCalories) : undefined,
          notes: additionalNotes.trim(),
          language: profile.language,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate diet plan. Please try again.");
      }

      const generatedPlan = data as DietPlan;
      setPlan(generatedPlan);
      setSelectedDayIndex(0);
      const saved = saveDietPlan(generatedPlan);
      setSavedPlan(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate diet plan.");
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleGroceryItem = (itemKey: string) => {
    setCheckedGroceries((prev) => ({
      ...prev,
      [itemKey]: !prev[itemKey],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">calendar_month</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-on-surface">AI 7-Day Diet Planner</h2>
            <p className="text-xs text-on-surface-variant">
              Personalized, culturally-tailored meal plans with grocery shopping lists and flexible alternatives.
            </p>
          </div>
        </div>
      </div>

      {/* Plan Form */}
      {!plan && (
        <div className="rounded-2xl bg-surface-container-low p-5 border border-outline-variant/40 shadow-sm space-y-5">
          {/* Goal Selector */}
          <div>
            <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-2">
              1. Your Health Goal
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoal(g.id)}
                  className={`p-3 rounded-xl text-left border transition-all ${
                    goal === g.id
                      ? "border-primary bg-primary/5 text-on-surface shadow-xs"
                      : "border-outline-variant/50 bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  <div className="font-bold text-xs text-on-surface flex items-center justify-between">
                    <span>{g.label}</span>
                    {goal === g.id && (
                      <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                    )}
                  </div>
                  <div className="text-[10px] mt-0.5 text-on-surface-variant">{g.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Diet Type & Cuisine Preference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-2">
                2. Dietary Pattern
              </label>
              <div className="space-y-1.5">
                {DIET_TYPES.map((dt) => (
                  <button
                    key={dt.id}
                    type="button"
                    onClick={() => setDietType(dt.id)}
                    className={`w-full px-3 py-2 text-xs rounded-xl text-left border transition-colors flex items-center justify-between ${
                      dietType === dt.id
                        ? "border-primary bg-primary/10 text-primary font-bold"
                        : "border-outline-variant/40 bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span>{dt.label}</span>
                    {dietType === dt.id && (
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-2">
                3. Regional Cuisine
              </label>
              <div className="space-y-1.5">
                {REGIONAL_PREFERENCES.map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => setRegionalPreference(rp.id)}
                    className={`w-full px-3 py-2 text-xs rounded-xl text-left border transition-colors flex items-center justify-between ${
                      regionalPreference === rp.id
                        ? "border-primary bg-primary/10 text-primary font-bold"
                        : "border-outline-variant/40 bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="truncate">{rp.label}</span>
                    {regionalPreference === rp.id && (
                      <span className="material-symbols-outlined text-[16px] shrink-0">check</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Age & Activity Level */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-outline-variant/30">
            <div>
              <label htmlFor={ageInputId} className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-1">
                Age
              </label>
              <input
                id={ageInputId}
                type="number"
                min={16}
                max={99}
                value={age}
                onChange={(e) => setAge(Number(e.target.value) || 25)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 text-on-surface"
              />
            </div>

            <div>
              <label htmlFor={calorieInputId} className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-1">
                Target Calories (Optional)
              </label>
              <input
                id={calorieInputId}
                type="number"
                placeholder="Auto-calculated if blank (e.g. 1800)"
                value={customCalories}
                onChange={(e) => setCustomCalories(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 text-on-surface"
              />
            </div>
          </div>

          {/* Activity Level */}
          <div>
            <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-1.5">
              Activity Level
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {ACTIVITY_LEVELS.map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => setActivityLevel(al.id)}
                  className={`px-3 py-2 text-xs rounded-xl text-left border transition-colors ${
                    activityLevel === al.id
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-outline-variant/40 bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {al.label}
                </button>
              ))}
            </div>
          </div>

          {/* Budget Tier */}
          <div>
            <label className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-1.5">
              Food Budget
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BUDGET_TIERS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBudget(b.id)}
                  className={`px-3 py-1.5 text-xs rounded-xl border transition-colors ${
                    budget === b.id
                      ? "border-primary bg-primary/10 text-primary font-bold"
                      : "border-outline-variant/40 bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Allergies & Avoid List */}
          <div>
            <label htmlFor={allergyInputId} className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-1.5">
              Allergies & Excluded Foods
            </label>
            <div className="flex gap-2 mb-2">
              <input
                id={allergyInputId}
                type="text"
                value={newAllergy}
                onChange={(e) => setNewAllergy(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddAllergy();
                  }
                }}
                placeholder="e.g. peanuts, prawns, mustard, lactose..."
                className="flex-1 text-xs px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 text-on-surface"
              />
              <button
                type="button"
                onClick={handleAddAllergy}
                className="px-3.5 py-2 rounded-xl bg-surface-container-highest text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {profile.avoidList.map((item) => (
                <span
                  key={`profile_${item}`}
                  className="px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface-variant text-xs flex items-center gap-1"
                >
                  <span>{item} (from profile)</span>
                </span>
              ))}
              {allergies.map((item) => (
                <span
                  key={`custom_${item}`}
                  className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium flex items-center gap-1"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAllergy(item)}
                    className="hover:text-error"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Additional Notes */}
          <div>
            <label htmlFor={notesInputId} className="block text-xs font-bold text-on-surface uppercase tracking-wider mb-1">
              Special preferences or notes:
            </label>
            <input
              id={notesInputId}
              type="text"
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="e.g. Prefer tea over coffee, like spicy lunch, eat dinner before 8 PM..."
              className="w-full text-xs px-3.5 py-2 rounded-xl bg-surface-container border border-outline-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 text-on-surface"
            />
          </div>

          {error && (
            <div className="rounded-xl p-3 bg-error-container/40 border border-error/30 text-on-error-container text-xs flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-error shrink-0">error</span>
              <div>{error}</div>
            </div>
          )}

          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGeneratePlan}
            className="w-full py-3.5 rounded-xl bg-primary text-on-primary text-sm font-bold shadow-md hover:brightness-105 disabled:opacity-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
          >
            {isGenerating ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Crafting your 7-day culinary plan & shopping list...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                Generate 7-Day Meal Plan
              </>
            )}
          </button>
        </div>
      )}

      {/* Generated Plan View */}
      {plan && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Header Card */}
          <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/40 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary mb-1">
                  7-Day Schedule
                </span>
                <h3 className="text-xl font-extrabold text-on-surface">{plan.planTitle}</h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{plan.overview}</p>
              </div>

              <button
                type="button"
                onClick={() => setPlan(null)}
                className="px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container-highest shrink-0"
              >
                Modify
              </button>
            </div>

            {/* Daily Target Summary */}
            <div className="pt-3 border-t border-outline-variant/30 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-xl p-2.5 bg-surface-container-low border border-outline-variant/30">
                <span className="block text-[10px] font-semibold text-on-surface-variant">Daily Calorie Target</span>
                <span className="block text-base font-extrabold text-primary">
                  ~{plan.dailyTargetSummary.targetCalories} kcal
                </span>
              </div>
              <div className="rounded-xl p-2.5 bg-surface-container-low border border-outline-variant/30">
                <span className="block text-[10px] font-semibold text-on-surface-variant">Protein</span>
                <span className="block text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  {plan.dailyTargetSummary.proteinGrams}g
                </span>
              </div>
              <div className="rounded-xl p-2.5 bg-surface-container-low border border-outline-variant/30">
                <span className="block text-[10px] font-semibold text-on-surface-variant">Carbs</span>
                <span className="block text-base font-extrabold text-amber-600 dark:text-amber-400">
                  {plan.dailyTargetSummary.carbsGrams}g
                </span>
              </div>
              <div className="rounded-xl p-2.5 bg-surface-container-low border border-outline-variant/30">
                <span className="block text-[10px] font-semibold text-on-surface-variant">Healthy Fats</span>
                <span className="block text-base font-extrabold text-rose-600 dark:text-rose-400">
                  {plan.dailyTargetSummary.fatGrams}g
                </span>
              </div>
            </div>
          </div>

          {/* 7-Day Tab Selector */}
          <div>
            <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
              {plan.days.map((d, idx) => (
                <button
                  key={d.dayNumber}
                  type="button"
                  onClick={() => setSelectedDayIndex(idx)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    selectedDayIndex === idx
                      ? "bg-primary text-on-primary shadow-xs"
                      : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  Day {d.dayNumber}
                </button>
              ))}
            </div>

            {/* Selected Day Meals */}
            {plan.days[selectedDayIndex] && (
              <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/40 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-sm text-on-surface">
                    {plan.days[selectedDayIndex].dayName || `Day ${plan.days[selectedDayIndex].dayNumber}`}
                  </h4>
                  {plan.days[selectedDayIndex].dailyTip && (
                    <span className="text-[11px] text-primary italic max-w-xs text-right">
                      💡 {plan.days[selectedDayIndex].dailyTip}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Breakfast */}
                  {plan.days[selectedDayIndex].meals?.breakfast && (
                    <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/30 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">wb_twilight</span>
                          Breakfast
                        </span>
                        <span className="font-extrabold text-on-surface">
                          ~{plan.days[selectedDayIndex].meals.breakfast.estimatedCalories ?? 0} kcal
                        </span>
                      </div>
                      <div className="font-bold text-xs text-on-surface">
                        {plan.days[selectedDayIndex].meals.breakfast.dish}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        Portion: {plan.days[selectedDayIndex].meals.breakfast.portion}
                      </div>
                      {plan.days[selectedDayIndex].meals.breakfast.alternative && (
                        <div className="pt-1.5 border-t border-outline-variant/20 text-[10px] text-on-surface-variant">
                          <span className="font-semibold text-primary">Alternative: </span>
                          {plan.days[selectedDayIndex].meals.breakfast.alternative}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Lunch */}
                  {plan.days[selectedDayIndex].meals?.lunch && (
                    <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/30 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-orange-700 dark:text-orange-300 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">sunny</span>
                          Lunch
                        </span>
                        <span className="font-extrabold text-on-surface">
                          ~{plan.days[selectedDayIndex].meals.lunch.estimatedCalories ?? 0} kcal
                        </span>
                      </div>
                      <div className="font-bold text-xs text-on-surface">
                        {plan.days[selectedDayIndex].meals.lunch.dish}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        Portion: {plan.days[selectedDayIndex].meals.lunch.portion}
                      </div>
                      {plan.days[selectedDayIndex].meals.lunch.alternative && (
                        <div className="pt-1.5 border-t border-outline-variant/20 text-[10px] text-on-surface-variant">
                          <span className="font-semibold text-primary">Alternative: </span>
                          {plan.days[selectedDayIndex].meals.lunch.alternative}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Snacks */}
                  {plan.days[selectedDayIndex].meals?.snacks && (
                    <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/30 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-teal-700 dark:text-teal-300 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">coffee</span>
                          Snacks
                        </span>
                        <span className="font-extrabold text-on-surface">
                          ~{plan.days[selectedDayIndex].meals.snacks.estimatedCalories ?? 0} kcal
                        </span>
                      </div>
                      <div className="font-bold text-xs text-on-surface">
                        {plan.days[selectedDayIndex].meals.snacks.dish}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        Portion: {plan.days[selectedDayIndex].meals.snacks.portion}
                      </div>
                      {plan.days[selectedDayIndex].meals.snacks.alternative && (
                        <div className="pt-1.5 border-t border-outline-variant/20 text-[10px] text-on-surface-variant">
                          <span className="font-semibold text-primary">Alternative: </span>
                          {plan.days[selectedDayIndex].meals.snacks.alternative}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Dinner */}
                  {plan.days[selectedDayIndex].meals?.dinner && (
                    <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/30 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]">bedtime</span>
                          Dinner
                        </span>
                        <span className="font-extrabold text-on-surface">
                          ~{plan.days[selectedDayIndex].meals.dinner.estimatedCalories ?? 0} kcal
                        </span>
                      </div>
                      <div className="font-bold text-xs text-on-surface">
                        {plan.days[selectedDayIndex].meals.dinner.dish}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        Portion: {plan.days[selectedDayIndex].meals.dinner.portion}
                      </div>
                      {plan.days[selectedDayIndex].meals.dinner.alternative && (
                        <div className="pt-1.5 border-t border-outline-variant/20 text-[10px] text-on-surface-variant">
                          <span className="font-semibold text-primary">Alternative: </span>
                          {plan.days[selectedDayIndex].meals.dinner.alternative}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Categorized Grocery Shopping List */}
          <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/40 space-y-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">shopping_cart</span>
              <h4 className="font-extrabold text-sm text-on-surface">Weekly Grocery Checklist</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {plan.groceryList.map((cat, cIdx) => (
                <div key={cIdx} className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/30 space-y-2">
                  <span className="font-bold text-xs text-primary uppercase tracking-wider block">
                    {cat.category}
                  </span>
                  <div className="space-y-1.5">
                    {cat.items.map((item, iIdx) => {
                      const itemKey = `${cIdx}_${iIdx}`;
                      const isChecked = !!checkedGroceries[itemKey];
                      return (
                        <label
                          key={itemKey}
                          className={`flex items-center gap-2 text-xs cursor-pointer select-none ${
                            isChecked ? "line-through text-on-surface-variant/60" : "text-on-surface"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleGroceryItem(itemKey)}
                            className="rounded border-outline-variant text-primary focus:ring-0"
                          />
                          <span>{item}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* General Guidelines */}
          {plan.generalGuidelines && plan.generalGuidelines.length > 0 && (
            <div className="rounded-2xl p-4 bg-surface-container-low border border-outline-variant/30 space-y-2">
              <h4 className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-emerald-600">health_and_safety</span>
                Wholesome Habit Guidelines
              </h4>
              <ul className="text-xs text-on-surface-variant space-y-1 list-disc list-inside">
                {plan.generalGuidelines.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Prominent Medical Disclaimer */}
          <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/30 text-on-surface flex items-start gap-2.5 leading-relaxed text-xs">
            <span className="material-symbols-outlined text-[20px] text-amber-600 shrink-0 mt-0.5">
              medical_information
            </span>
            <div>
              <span className="font-bold text-on-surface">Important Medical Disclaimer: </span>
              {plan.medicalDisclaimer}
            </div>
          </div>
        </div>
      )}

      {/* Previously Saved Plan quick banner */}
      {!plan && savedPlan && (
        <div className="rounded-xl p-3.5 bg-surface-container border border-outline-variant/30 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-on-surface">Saved Plan: {savedPlan.plan.planTitle}</div>
            <div className="text-[10px] text-on-surface-variant">
              Created {new Date(savedPlan.createdAt).toLocaleDateString()} • ~
              {savedPlan.plan.dailyTargetSummary.targetCalories} kcal/day
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPlan(savedPlan.plan)}
            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:brightness-105"
          >
            Open Plan
          </button>
        </div>
      )}
    </div>
  );
};
