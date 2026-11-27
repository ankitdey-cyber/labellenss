import React, { useState } from "react";
import type { TranslationStrings } from "../i18n/translations";
import type { UserProfile } from "../types";
import { MealChecker } from "./MealChecker";
import { DietPlanner } from "./DietPlanner";
import { DiabetesPlanner } from "./DiabetesPlanner";
import { DIABETES_STRINGS } from "../i18n/diabetes";

interface NutritionScreenProps {
  profile: UserProfile;
  t: TranslationStrings;
}

export const NutritionScreen: React.FC<NutritionScreenProps> = ({ profile }) => {
  const [subTab, setSubTab] = useState<"checker" | "planner" | "diabetes">("checker");

  return (
    <div className="space-y-6">
      {/* Top Segmented Sub-Nav */}
      <div className="p-1 rounded-2xl bg-surface-container-high/80 backdrop-blur-md flex items-center gap-1 border border-outline-variant/30 max-w-md mx-auto">
        <button
          type="button"
          onClick={() => setSubTab("checker")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
            subTab === "checker"
              ? "bg-surface-container-lowest text-primary shadow-sm"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">lunch_dining</span>
          <span>Meal Checker</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("planner")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
            subTab === "planner"
              ? "bg-surface-container-lowest text-primary shadow-sm"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">calendar_month</span>
          <span>Diet Planner</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("diabetes")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
            subTab === "diabetes"
              ? "bg-surface-container-lowest text-primary shadow-sm"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">glucose</span>
          <span>{DIABETES_STRINGS[profile.language].tabLabel}</span>
        </button>
      </div>

      {/* Active Feature View */}
      {subTab === "checker" ? (
        <MealChecker profile={profile} />
      ) : subTab === "planner" ? (
        <DietPlanner profile={profile} />
      ) : (
        <DiabetesPlanner profile={profile} />
      )}
    </div>
  );
};
