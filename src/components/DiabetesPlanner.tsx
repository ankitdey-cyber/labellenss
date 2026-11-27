import React, { useId, useState } from "react";
import { DIABETES_STRINGS, type DiabetesStrings } from "../i18n/diabetes";
import {
  DIABETES_MEAL_SLOTS,
  type DiabetesActivityLevel,
  type DiabetesCarbTargets,
  type DiabetesDietType,
  type DiabetesMeal,
  type DiabetesMealSlot,
  type DiabetesPlan,
  type DiabetesRegion,
  type DiabetesType,
  type SavedDiabetesPlan,
  type UserProfile,
} from "../types";
import { isDiabetesPlan, supervisionFor } from "../utils/diabetesPlan";
import { deleteDiabetesPlan, loadDiabetesPlans, saveDiabetesPlan } from "../utils/storage";

interface DiabetesPlannerProps {
  profile: UserProfile;
}

const TYPES: DiabetesType[] = ["type2", "type1", "gestational", "unspecified"];
const ACTIVITY: DiabetesActivityLevel[] = ["sedentary", "light", "moderate", "active"];
const DIETS: DiabetesDietType[] = ["vegetarian", "non_vegetarian"];
const REGIONS: DiabetesRegion[] = ["bengali", "north_indian", "south_indian", "pan_indian"];

const MEAL_ICONS: Record<DiabetesMealSlot, { icon: string; color: string }> = {
  breakfast: { icon: "wb_twilight", color: "text-amber-700 dark:text-amber-300" },
  lunch: { icon: "sunny", color: "text-orange-700 dark:text-orange-300" },
  eveningSnack: { icon: "coffee", color: "text-teal-700 dark:text-teal-300" },
  dinner: { icon: "bedtime", color: "text-indigo-700 dark:text-indigo-300" },
};

const chip = (active: boolean) =>
  `px-3 py-2 text-xs rounded-xl text-left border transition-colors ${
    active
      ? "border-primary bg-primary/10 text-primary font-bold"
      : "border-outline-variant/40 bg-surface-container text-on-surface hover:bg-surface-container-high"
  }`;

const inputCls =
  "w-full text-xs px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 text-on-surface";

const labelCls = "block text-xs font-bold text-on-surface uppercase tracking-wider mb-1.5";

function inRange(raw: string, min: number, max: number): boolean {
  if (raw.trim() === "") return true;
  const n = Number(raw);
  return Number.isFinite(n) && n >= min && n <= max;
}

/** Fixed, non-AI safety notice. Always shown on the form and on every plan. */
const SafetyNotice: React.FC<{ s: DiabetesStrings }> = ({ s }) => (
  <div
    role="note"
    className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/30 text-on-surface flex items-start gap-2.5 leading-relaxed text-xs"
  >
    <span className="material-symbols-outlined text-[20px] text-amber-600 shrink-0 mt-0.5">medical_information</span>
    <div className="space-y-1.5">
      <div className="font-bold">{s.notMedicalTitle}</div>
      <p className="text-on-surface-variant">{s.notMedicalBody}</p>
      <p className="font-semibold">{s.consult}</p>
    </div>
  </div>
);

const SupervisionBanner: React.FC<{ s: DiabetesStrings; reason: DiabetesPlan["supervisionReason"] }> = ({
  s,
  reason,
}) => {
  if (!reason) return null;
  const copy = s.supervision[reason];
  return (
    <div
      role="alert"
      className="rounded-2xl p-4 bg-error-container/50 border-2 border-error/50 text-on-surface flex items-start gap-2.5 leading-relaxed"
    >
      <span className="material-symbols-outlined text-[22px] text-error shrink-0 mt-0.5">supervisor_account</span>
      <div className="space-y-1">
        <div className="font-extrabold text-sm">{copy.title}</div>
        <p className="text-xs text-on-surface-variant">{copy.body}</p>
      </div>
    </div>
  );
};

const MealCard: React.FC<{
  s: DiabetesStrings;
  slot: DiabetesMealSlot;
  meal: DiabetesMeal;
  target?: number;
}> = ({ s, slot, meal, target }) => (
  <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/30 space-y-2">
    <div className="flex items-center justify-between text-xs gap-2">
      <span className={`font-bold flex items-center gap-1 ${MEAL_ICONS[slot].color}`}>
        <span className="material-symbols-outlined text-[16px]">{MEAL_ICONS[slot].icon}</span>
        {s.meals[slot]}
      </span>
      <span className="text-right">
        <span className="font-extrabold text-amber-700 dark:text-amber-300">
          ~{meal.carbsGrams} g {s.carbs}
        </span>
        {target !== undefined && (
          <span className="block text-[10px] text-on-surface-variant">{s.mealTarget(target)}</span>
        )}
      </span>
    </div>
    <div className="font-bold text-xs text-on-surface">{meal.dish}</div>
    <div className="text-[11px] text-on-surface-variant">
      <span className="font-semibold">{s.serving}: </span>
      {meal.servingSize}
    </div>
    <div className="grid grid-cols-4 gap-1 text-center text-[10px]">
      {[
        [s.calories, `~${meal.calories}`],
        [s.protein, `~${meal.proteinGrams} g`],
        [s.fat, `~${meal.fatGrams} g`],
        [s.fibre, `~${meal.fibreGrams} g`],
      ].map(([label, value]) => (
        <div key={label} className="rounded-lg bg-surface-container px-1 py-1">
          <div className="text-on-surface-variant">{label}</div>
          <div className="font-bold text-on-surface">{value}</div>
        </div>
      ))}
    </div>
    <div className="text-[10px] text-on-surface-variant">
      <span className="font-semibold">{s.addedSugar}: </span>
      {meal.addedSugarGrams === null ? s.sugarUnknown : `~${meal.addedSugarGrams} g`}
      {meal.addedSugarNote && ` · ${meal.addedSugarNote}`}
    </div>
    {(meal.healthierAlternative || meal.portionTip) && (
      <div className="pt-1.5 border-t border-outline-variant/20 text-[10px] text-on-surface-variant space-y-1">
        {meal.healthierAlternative && (
          <div>
            <span className="font-semibold text-primary">{s.alternative}: </span>
            {meal.healthierAlternative}
          </div>
        )}
        {meal.portionTip && (
          <div>
            <span className="font-semibold text-primary">{s.portionTip}: </span>
            {meal.portionTip}
          </div>
        )}
      </div>
    )}
  </div>
);

export const DiabetesPlanner: React.FC<DiabetesPlannerProps> = ({ profile }) => {
  const s = DIABETES_STRINGS[profile.language];

  // Form state lives only in memory; it is never written to storage.
  const [diabetesType, setDiabetesType] = useState<DiabetesType>("type2");
  const [age, setAge] = useState("45");
  const [activityLevel, setActivityLevel] = useState<DiabetesActivityLevel>("light");
  const [dietType, setDietType] = useState<DiabetesDietType>("vegetarian");
  const [region, setRegion] = useState<DiabetesRegion>("bengali");
  const [budget, setBudget] = useState("250");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [newAllergy, setNewAllergy] = useState("");
  const [dailyCarbs, setDailyCarbs] = useState("");
  const [mealCarbs, setMealCarbs] = useState<Record<DiabetesMealSlot, string>>({
    breakfast: "",
    lunch: "",
    eveningSnack: "",
    dinner: "",
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<DiabetesPlan | null>(null);
  const [saved, setSaved] = useState<SavedDiabetesPlan[]>(() => loadDiabetesPlans());
  const [dayIdx, setDayIdx] = useState(0);

  const ids = { age: useId(), budget: useId(), allergy: useId(), daily: useId() };

  const ageNum = Number(age);
  const formSupervision = supervisionFor({
    diabetesType,
    age: Number.isFinite(ageNum) && ageNum > 0 ? ageNum : 99,
  });

  const addAllergy = () => {
    const v = newAllergy.trim();
    if (v && !allergies.includes(v)) setAllergies([...allergies, v]);
    setNewAllergy("");
  };

  const handleGenerate = async () => {
    setError(null);
    const numbersOk =
      age.trim() !== "" &&
      inRange(age, 5, 110) &&
      budget.trim() !== "" &&
      inRange(budget, 50, 10000) &&
      inRange(dailyCarbs, 20, 500) &&
      DIABETES_MEAL_SLOTS.every((slot) => inRange(mealCarbs[slot], 5, 200));
    if (!numbersOk) {
      setError(s.invalidNumber);
      return;
    }

    let carbTargets: DiabetesCarbTargets | undefined;
    const perMeal: Partial<Record<DiabetesMealSlot, number>> = {};
    for (const slot of DIABETES_MEAL_SLOTS) {
      if (mealCarbs[slot].trim()) perMeal[slot] = Number(mealCarbs[slot]);
    }
    if (dailyCarbs.trim() || Object.keys(perMeal).length) {
      carbTargets = {};
      if (dailyCarbs.trim()) carbTargets.dailyGrams = Number(dailyCarbs);
      if (Object.keys(perMeal).length) carbTargets.perMeal = perMeal;
    }

    setIsGenerating(true);
    try {
      let res: Response;
      try {
        res = await fetch("/api/generate-diabetes-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            diabetesType,
            age: Number(age),
            activityLevel,
            dietType,
            allergies,
            avoidList: profile.avoidList,
            regionalPreference: region,
            dailyBudgetInr: Number(budget),
            carbTargets,
            language: profile.language,
          }),
        });
      } catch {
        throw new Error(s.networkError);
      }

      let data: unknown = null;
      try {
        data = await res.json();
      } catch {
        // Non-JSON response (e.g. proxy error page)
      }
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && typeof (data as { error?: unknown }).error === "string"
            ? (data as { error: string }).error
            : s.genericError;
        throw new Error(msg);
      }
      if (!isDiabetesPlan(data)) throw new Error(s.genericError);

      setPlan(data);
      setDayIdx(0);
      setSaved(saveDiabetesPlan(data, profile.language));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : s.genericError);
    } finally {
      setIsGenerating(false);
    }
  };

  const day = plan?.days[dayIdx];
  const maxCarbs = plan ? Math.max(...plan.days.map((d) => d.totals.carbsGrams), 1) : 1;
  const locale = profile.language === "en" ? "en-IN" : profile.language === "bn" ? "bn-IN" : "hi-IN";

  return (
    <div className="space-y-6">
      {/* Intro header */}
      <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">glucose</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-on-surface">{s.title}</h2>
            <p className="text-xs text-on-surface-variant">{s.subtitle}</p>
          </div>
        </div>
      </div>

      {!plan && (
        <>
          <SafetyNotice s={s} />
          <SupervisionBanner s={s} reason={formSupervision} />

          <div className="rounded-2xl bg-surface-container-low p-5 border border-outline-variant/40 shadow-sm space-y-5">
            {/* Diabetes type */}
            <div>
              <span className={labelCls}>{s.typeLabel}</span>
              <div className="grid grid-cols-2 gap-1.5">
                {TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={diabetesType === t}
                    onClick={() => setDiabetesType(t)}
                    className={chip(diabetesType === t)}
                  >
                    {s.types[t]}
                  </button>
                ))}
              </div>
            </div>

            {/* Age & budget */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor={ids.age} className={labelCls}>
                  {s.ageLabel}
                </label>
                <input
                  id={ids.age}
                  type="number"
                  inputMode="numeric"
                  min={5}
                  max={110}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor={ids.budget} className={labelCls}>
                  {s.budgetLabel}
                </label>
                <input
                  id={ids.budget}
                  type="number"
                  inputMode="numeric"
                  min={50}
                  max={10000}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className={inputCls}
                />
                <p className="text-[10px] text-on-surface-variant mt-1">{s.budgetHint}</p>
              </div>
            </div>

            {/* Activity */}
            <div>
              <span className={labelCls}>{s.activityLabel}</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {ACTIVITY.map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={activityLevel === a}
                    onClick={() => setActivityLevel(a)}
                    className={chip(activityLevel === a)}
                  >
                    {s.activity[a]}
                  </button>
                ))}
              </div>
            </div>

            {/* Diet & region */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className={labelCls}>{s.dietLabel}</span>
                <div className="space-y-1.5">
                  {DIETS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={dietType === d}
                      onClick={() => setDietType(d)}
                      className={`w-full ${chip(dietType === d)}`}
                    >
                      {s.diets[d]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className={labelCls}>{s.regionLabel}</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {REGIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={region === r}
                      onClick={() => setRegion(r)}
                      className={chip(region === r)}
                    >
                      {s.regions[r]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Allergies */}
            <div>
              <label htmlFor={ids.allergy} className={labelCls}>
                {s.allergyLabel}
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  id={ids.allergy}
                  type="text"
                  value={newAllergy}
                  onChange={(e) => setNewAllergy(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addAllergy();
                    }
                  }}
                  placeholder={s.allergyPlaceholder}
                  className={`flex-1 ${inputCls}`}
                />
                <button
                  type="button"
                  onClick={addAllergy}
                  className="px-3.5 py-2 rounded-xl bg-surface-container-highest text-on-surface text-xs font-semibold hover:bg-surface-container-high transition-colors"
                >
                  {s.add}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {profile.avoidList.map((item) => (
                  <span
                    key={`p_${item}`}
                    className="px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface-variant text-xs"
                  >
                    {item} ({s.fromProfile})
                  </span>
                ))}
                {allergies.map((item) => (
                  <span
                    key={`a_${item}`}
                    className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium flex items-center gap-1"
                  >
                    {item}
                    <button
                      type="button"
                      aria-label={`${s.delete} ${item}`}
                      onClick={() => setAllergies(allergies.filter((a) => a !== item))}
                      className="hover:text-error"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Clinician carbohydrate targets */}
            <div className="rounded-xl p-4 bg-surface-container border border-outline-variant/40 space-y-3">
              <div>
                <div className="text-xs font-bold text-on-surface">{s.carbTitle}</div>
                <p className="text-[11px] text-on-surface-variant mt-0.5">{s.carbHint}</p>
              </div>
              <div>
                <label htmlFor={ids.daily} className="block text-[11px] font-semibold text-on-surface mb-1">
                  {s.dailyCarbLabel}
                </label>
                <input
                  id={ids.daily}
                  type="number"
                  inputMode="numeric"
                  min={20}
                  max={500}
                  placeholder={s.gramsPlaceholder}
                  value={dailyCarbs}
                  onChange={(e) => setDailyCarbs(e.target.value)}
                  className={`${inputCls} sm:max-w-[12rem]`}
                />
              </div>
              <div>
                <span className="block text-[11px] font-semibold text-on-surface mb-1">{s.perMealLabel}</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DIABETES_MEAL_SLOTS.map((slot) => (
                    <label key={slot} className="text-[10px] text-on-surface-variant">
                      {s.meals[slot]}
                      <input
                        type="number"
                        inputMode="numeric"
                        min={5}
                        max={200}
                        placeholder={s.gramsPlaceholder}
                        value={mealCarbs[slot]}
                        onChange={(e) => setMealCarbs({ ...mealCarbs, [slot]: e.target.value })}
                        className={`mt-0.5 ${inputCls}`}
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-on-surface-variant flex items-start gap-1.5">
              <span className="material-symbols-outlined text-[16px] shrink-0">lock</span>
              {s.privacyNote}
            </p>

            {error && (
              <div
                role="alert"
                className="rounded-xl p-3 bg-error-container/40 border border-error/30 text-on-error-container text-xs flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] text-error shrink-0">error</span>
                <div>
                  <div className="font-bold">{s.errorTitle}</div>
                  <div>{error}</div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={isGenerating}
              onClick={handleGenerate}
              className="w-full py-3.5 rounded-xl bg-primary text-on-primary text-sm font-bold shadow-md hover:brightness-105 disabled:opacity-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {s.generating}
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
                  {error ? s.retry : s.generate}
                </>
              )}
            </button>
            {isGenerating && <p className="text-center text-[11px] text-on-surface-variant">{s.generatingHint}</p>}
          </div>

          {/* Saved plans */}
          {saved.length > 0 && (
            <div className="rounded-2xl bg-surface-container p-4 border border-outline-variant/30 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-on-surface">{s.savedPlans}</h3>
                <span className="text-[10px] text-on-surface-variant">{s.savedOnDevice}</span>
              </div>
              {saved.map((sp) => (
                <div
                  key={sp.id}
                  className="rounded-xl p-3 bg-surface-container-low border border-outline-variant/30 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-on-surface truncate">{sp.plan.planTitle || s.title}</div>
                    <div className="text-[10px] text-on-surface-variant">
                      {s.createdOn(new Date(sp.createdAt).toLocaleDateString(locale))}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPlan(sp.plan);
                        setDayIdx(0);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:brightness-105"
                    >
                      {s.open}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaved(deleteDiabetesPlan(sp.id))}
                      className="px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container-highest"
                    >
                      {s.delete}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {plan && day && (
        <div className="space-y-5">
          <SupervisionBanner s={s} reason={plan.supervisionReason} />
          <SafetyNotice s={s} />

          {/* Plan header */}
          <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/40 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 mb-1">
                  {s.estimatesBadge}
                </span>
                <h3 className="text-xl font-extrabold text-on-surface">{plan.planTitle || s.title}</h3>
                {plan.overview && (
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{plan.overview}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPlan(null)}
                className="px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container-highest shrink-0"
              >
                {s.newPlan}
              </button>
            </div>

            {/* Estimated daily carbs across the week */}
            <div className="pt-3 border-t border-outline-variant/30">
              <div className="text-[10px] font-semibold text-on-surface-variant mb-2">{s.weeklyCarbs}</div>
              <div className="grid grid-cols-7 gap-1.5 items-end h-20">
                {plan.days.map((d, i) => (
                  <button
                    key={d.dayNumber}
                    type="button"
                    onClick={() => setDayIdx(i)}
                    className="flex flex-col items-center justify-end h-full gap-1"
                    aria-label={`${s.day(d.dayNumber)}: ~${d.totals.carbsGrams} g`}
                  >
                    <span className="text-[9px] font-bold text-on-surface">~{d.totals.carbsGrams}</span>
                    <span
                      className={`w-full rounded-t-md ${i === dayIdx ? "bg-primary" : "bg-primary/30"}`}
                      style={{ height: `${Math.max(8, (d.totals.carbsGrams / maxCarbs) * 100)}%` }}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Target check or no-target note */}
          {plan.carbTargetCheck ? (
            <div className="rounded-2xl p-4 bg-surface-container-low border border-primary/30 text-xs space-y-1">
              <div className="font-bold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-primary">target</span>
                {s.targetTitle}
              </div>
              {plan.carbTargetCheck.dailyTargetGrams !== null && (
                <div className="text-on-surface">{s.targetDaily(plan.carbTargetCheck.dailyTargetGrams)}</div>
              )}
              {plan.carbTargetCheck.daysWithinDailyTarget !== null && (
                <div className="text-on-surface-variant">
                  {s.daysWithin(plan.carbTargetCheck.daysWithinDailyTarget, plan.carbTargetCheck.tolerancePercent)}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl p-4 bg-surface-container-low border border-outline-variant/30 text-xs text-on-surface-variant flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary shrink-0">info</span>
              {s.noTargetNote}
            </div>
          )}

          {/* Day selector */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {plan.days.map((d, i) => (
              <button
                key={d.dayNumber}
                type="button"
                onClick={() => setDayIdx(i)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  i === dayIdx
                    ? "bg-primary text-on-primary shadow-xs"
                    : "bg-surface-container hover:bg-surface-container-high text-on-surface-variant"
                }`}
              >
                {s.day(d.dayNumber)}
              </button>
            ))}
          </div>

          {/* Selected day */}
          <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/40 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-extrabold text-sm text-on-surface">
                {s.day(day.dayNumber)}
                {day.dayName && day.dayName !== s.day(day.dayNumber) ? ` · ${day.dayName}` : ""}
              </h4>
              {day.dailyTip && (
                <span className="text-[11px] text-primary italic max-w-xs text-right">💡 {day.dailyTip}</span>
              )}
            </div>

            <div className="rounded-xl p-3 bg-surface-container-low border border-outline-variant/30">
              <div className="text-[10px] font-semibold text-on-surface-variant mb-1.5">{s.dayTotals}</div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-center text-[10px]">
                {[
                  [s.carbs, `~${day.totals.carbsGrams} g`, "text-amber-700 dark:text-amber-300"],
                  [s.calories, `~${day.totals.calories}`, "text-primary"],
                  [s.protein, `~${day.totals.proteinGrams} g`, "text-emerald-600 dark:text-emerald-400"],
                  [s.fat, `~${day.totals.fatGrams} g`, "text-rose-600 dark:text-rose-400"],
                  [s.fibre, `~${day.totals.fibreGrams} g`, "text-on-surface"],
                  [
                    s.addedSugar,
                    day.totals.addedSugarGrams === null ? s.sugarUnknown : `~${day.totals.addedSugarGrams} g`,
                    "text-on-surface",
                  ],
                ].map(([label, value, color]) => (
                  <div key={label} className="rounded-lg bg-surface-container px-1 py-1.5">
                    <div className="text-on-surface-variant">{label}</div>
                    <div className={`font-extrabold text-xs ${color}`}>{value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DIABETES_MEAL_SLOTS.map((slot) => (
                <MealCard
                  key={slot}
                  s={s}
                  slot={slot}
                  meal={day.meals[slot]}
                  target={plan.carbTargetCheck?.perMealTargets[slot]}
                />
              ))}
            </div>
          </div>

          {plan.generalGuidelines.length > 0 && (
            <div className="rounded-2xl p-4 bg-surface-container-low border border-outline-variant/30 space-y-2">
              <h4 className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-emerald-600">tips_and_updates</span>
                {s.guidelines}
              </h4>
              <ul className="text-xs text-on-surface-variant space-y-1 list-disc list-inside">
                {plan.generalGuidelines.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
          )}

          {plan.removedUnsafeItems > 0 && (
            <p className="text-[10px] text-on-surface-variant italic">{s.removedNote(plan.removedUnsafeItems)}</p>
          )}
        </div>
      )}
    </div>
  );
};
