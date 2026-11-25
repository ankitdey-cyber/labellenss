import React, { useState, useRef, useId } from "react";
import type { MealAnalysis, SavedMealScan, UserProfile } from "../types";
import { processLabelImage, type ProcessedLabelImage } from "../utils/image";
import { saveMealHistory, loadMealHistory } from "../utils/storage";

interface MealCheckerProps {
  profile: UserProfile;
}

const PORTION_MULTIPLIERS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

export const MealChecker: React.FC<MealCheckerProps> = ({ profile }) => {
  const [selectedImage, setSelectedImage] = useState<ProcessedLabelImage | null>(null);
  const [mealNotes, setMealNotes] = useState("");
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [portionScale, setPortionScale] = useState(1.0);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [pastMeals, setPastMeals] = useState<SavedMealScan[]>(() => loadMealHistory());

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const notesInputId = useId();

  const handleImageFile = async (file: File) => {
    setError(null);
    setAnalysis(null);
    setSavedSuccess(false);
    try {
      const processed = await processLabelImage(file);
      setSelectedImage(processed);
    } catch {
      setError("Unable to read image. Please try another photo.");
    }
  };

  const handleAnalyseMeal = async () => {
    if (!selectedImage || isAnalysing) return;
    setIsAnalysing(true);
    setError(null);
    setSavedSuccess(false);

    try {
      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mimeType,
          language: profile.language,
          avoidList: profile.avoidList,
          notes: mealNotes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze meal. Please try again.");
      }

      setAnalysis(data as MealAnalysis);
      setPortionScale(1.0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong during meal analysis.");
    } finally {
      setIsAnalysing(false);
    }
  };

  const handleSaveMeal = () => {
    if (!analysis) return;
    const newRecord: SavedMealScan = {
      id: `meal_${Date.now()}`,
      scannedAt: new Date().toISOString(),
      thumbnail: selectedImage?.thumbnailUrl || "",
      language: profile.language,
      analysis,
    };
    const nextList = [newRecord, ...pastMeals].slice(0, 20);
    setPastMeals(nextList);
    saveMealHistory(nextList);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const resetAll = () => {
    setSelectedImage(null);
    setAnalysis(null);
    setError(null);
    setMealNotes("");
    setPortionScale(1.0);
  };

  // Scaled calculations based on portion factor
  const scaledCalories = analysis
    ? {
        min: Math.round((Number(analysis.nutrition.calories.min) || 0) * portionScale),
        max: Math.round((Number(analysis.nutrition.calories.max) || 0) * portionScale),
        avg: Math.round((Number(analysis.nutrition.calories.average) || 0) * portionScale),
      }
    : null;

  const scaledProtein = analysis
    ? {
        min: Math.round((Number(analysis.nutrition.proteinGrams.min) || 0) * portionScale * 10) / 10,
        max: Math.round((Number(analysis.nutrition.proteinGrams.max) || 0) * portionScale * 10) / 10,
        avg: Math.round((Number(analysis.nutrition.proteinGrams.average) || 0) * portionScale * 10) / 10,
      }
    : null;

  const scaledCarbs = analysis
    ? {
        min: Math.round((Number(analysis.nutrition.carbsGrams.min) || 0) * portionScale * 10) / 10,
        max: Math.round((Number(analysis.nutrition.carbsGrams.max) || 0) * portionScale * 10) / 10,
        avg: Math.round((Number(analysis.nutrition.carbsGrams.average) || 0) * portionScale * 10) / 10,
      }
    : null;

  const scaledFat = analysis
    ? {
        min: Math.round((Number(analysis.nutrition.fatGrams.min) || 0) * portionScale * 10) / 10,
        max: Math.round((Number(analysis.nutrition.fatGrams.max) || 0) * portionScale * 10) / 10,
        avg: Math.round((Number(analysis.nutrition.fatGrams.average) || 0) * portionScale * 10) / 10,
      }
    : null;

  const scaledFiber = analysis?.nutrition.fiberGrams
    ? {
        min: Math.round((Number(analysis.nutrition.fiberGrams.min) || 0) * portionScale * 10) / 10,
        max: Math.round((Number(analysis.nutrition.fiberGrams.max) || 0) * portionScale * 10) / 10,
        avg: Math.round((Number(analysis.nutrition.fiberGrams.average) || 0) * portionScale * 10) / 10,
      }
    : null;

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">lunch_dining</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-on-surface">AI Meal Checker</h2>
            <p className="text-xs text-on-surface-variant">
              Snap or upload your cooked meal to identify dishes, macro estimates, and hidden oils.
            </p>
          </div>
        </div>
      </div>

      {/* Upload & Photo Capture Form */}
      {!analysis && (
        <div className="space-y-4">
          <input
            type="file"
            ref={cameraInputRef}
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImageFile(f);
            }}
          />
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImageFile(f);
            }}
          />

          {selectedImage ? (
            <div className="relative rounded-2xl overflow-hidden border border-outline-variant bg-surface-container-low shadow-sm">
              <img
                src={selectedImage.previewUrl}
                alt="Selected meal"
                className="w-full max-h-72 object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                title="Change image"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          ) : (
            <div className="border-2 border-dashed border-outline-variant/60 rounded-2xl p-6 text-center bg-surface-container-lowest/50 hover:bg-surface-container-lowest transition-colors">
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-secondary-container/40 text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[32px]">photo_camera</span>
              </div>
              <h3 className="font-semibold text-sm text-on-surface mb-1">Capture or Upload Your Meal</h3>
              <p className="text-xs text-on-surface-variant mb-4 max-w-sm mx-auto">
                Take a clear top-down or angled photo of your plate or bowl.
              </p>
              <div className="flex flex-wrap gap-2.5 justify-center">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-semibold shadow-sm hover:brightness-105 active:scale-95 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">photo_camera</span>
                  Take Photo
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container-highest active:scale-95 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">upload_file</span>
                  Choose File
                </button>
              </div>
            </div>
          )}

          {/* Optional context notes */}
          {selectedImage && (
            <div className="space-y-3">
              <div>
                <label htmlFor={notesInputId} className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Optional notes (e.g., &quot;Ate with 2 chapatis&quot;, &quot;Restaurant-style curry&quot;):
                </label>
                <input
                  id={notesInputId}
                  type="text"
                  value={mealNotes}
                  onChange={(e) => setMealNotes(e.target.value)}
                  placeholder="e.g. Home-cooked with mustard oil, no sugar added..."
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 text-on-surface"
                />
              </div>

              <button
                type="button"
                disabled={isAnalysing}
                onClick={handleAnalyseMeal}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-on-primary text-sm font-bold shadow-md hover:brightness-105 disabled:opacity-50 active:scale-[0.99] transition-all"
              >
                {isAnalysing ? (
                  <>
                    <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Analyzing meal & calculating estimates...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">psychology</span>
                    Analyze Meal Nutrition
                  </>
                )}
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl p-3 bg-error-container/40 border border-error/30 text-on-error-container text-xs flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-error shrink-0">error</span>
              <div>
                <span className="font-semibold">Analysis Notice: </span>
                {error}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Analysis Results View */}
      {analysis && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* Dish Title & Cooking Style Card */}
          <div className="rounded-2xl bg-surface-container p-5 border border-outline-variant/40 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary mb-1">
                  {analysis.cookingStyle}
                </span>
                <h3 className="text-xl font-extrabold text-on-surface leading-tight">
                  {analysis.dishName}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Reference: {analysis.servingSizeDescription}
                </p>
              </div>

              <div className="flex flex-col items-center justify-center px-3 py-2 rounded-xl bg-surface-container-highest border border-outline-variant/40 shrink-0">
                <span className="text-[10px] uppercase font-bold text-on-surface-variant">Health</span>
                <span className="text-xl font-extrabold text-primary">
                  {analysis.healthScore}
                  <span className="text-xs font-normal text-on-surface-variant">/10</span>
                </span>
              </div>
            </div>

            {/* Interactive Portion Size Scaling */}
            <div className="pt-2 border-t border-outline-variant/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-on-surface">Adjust Portion Size:</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-secondary-container text-on-secondary-container">
                  {portionScale === 1.0 ? "1x (Standard)" : `${portionScale}x`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PORTION_MULTIPLIERS.map((factor) => (
                  <button
                    key={factor}
                    type="button"
                    onClick={() => setPortionScale(factor)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                      portionScale === factor
                        ? "bg-primary text-on-primary font-bold shadow-xs"
                        : "bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest"
                    }`}
                  >
                    {factor}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Calorie & Macronutrient Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/40 text-center">
              <span className="block text-[11px] font-semibold text-on-surface-variant">Calories</span>
              <span className="block text-lg font-extrabold text-primary my-0.5">
                {scaledCalories?.avg} <span className="text-[10px] font-normal">kcal</span>
              </span>
              <span className="text-[10px] text-on-surface-variant">
                Range: {scaledCalories?.min}–{scaledCalories?.max}
              </span>
            </div>

            <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/40 text-center">
              <span className="block text-[11px] font-semibold text-on-surface-variant">Protein</span>
              <span className="block text-lg font-extrabold text-emerald-600 dark:text-emerald-400 my-0.5">
                {scaledProtein?.avg} <span className="text-[10px] font-normal">g</span>
              </span>
              <span className="text-[10px] text-on-surface-variant">
                Range: {scaledProtein?.min}–{scaledProtein?.max}
              </span>
            </div>

            <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/40 text-center">
              <span className="block text-[11px] font-semibold text-on-surface-variant">Carbs</span>
              <span className="block text-lg font-extrabold text-amber-600 dark:text-amber-400 my-0.5">
                {scaledCarbs?.avg} <span className="text-[10px] font-normal">g</span>
              </span>
              <span className="text-[10px] text-on-surface-variant">
                Range: {scaledCarbs?.min}–{scaledCarbs?.max}
              </span>
            </div>

            <div className="rounded-xl p-3.5 bg-surface-container-low border border-outline-variant/40 text-center">
              <span className="block text-[11px] font-semibold text-on-surface-variant">Fat</span>
              <span className="block text-lg font-extrabold text-rose-600 dark:text-rose-400 my-0.5">
                {scaledFat?.avg} <span className="text-[10px] font-normal">g</span>
              </span>
              <span className="text-[10px] text-on-surface-variant">
                Range: {scaledFat?.min}–{scaledFat?.max}
              </span>
            </div>
          </div>

          {/* Fiber & Dietary Suitability Chips */}
          <div className="rounded-xl p-3 bg-surface-container-lowest border border-outline-variant/40 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px]">grain</span>
              <span>Dietary Fiber: </span>
              <span className="font-bold text-on-surface">
                {scaledFiber ? `${scaledFiber.avg}g (${scaledFiber.min}–${scaledFiber.max}g)` : "Low/Trace"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {analysis.dietarySuitability.isVegetarian && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  Vegetarian
                </span>
              )}
              {analysis.dietarySuitability.isVegan && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  Vegan
                </span>
              )}
              {analysis.dietarySuitability.isGlutenFree && (
                <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                  Gluten-Free
                </span>
              )}
              {analysis.dietarySuitability.isDairyFree && (
                <span className="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[10px] font-bold">
                  Dairy-Free
                </span>
              )}
            </div>
          </div>

          {/* Crucial Assumptions Callout (Hidden Oils, Butter, Sauces) */}
          <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/30 text-on-surface space-y-2">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-xs">
              <span className="material-symbols-outlined text-[20px]">water_drop</span>
              <span>Cooking Assumptions & Hidden Ingredients</span>
            </div>
            <ul className="text-xs text-on-surface-variant space-y-1 list-disc list-inside">
              {analysis.hiddenIngredientsAssumptions.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Visible Ingredients */}
          <div className="rounded-2xl p-4 bg-surface-container border border-outline-variant/30 space-y-2.5">
            <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider">
              Visibly Identified Ingredients
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {analysis.visibleIngredients.map((ing, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface text-xs font-medium"
                >
                  {ing}
                </span>
              ))}
            </div>
          </div>

          {/* Health Highlights & Watch-Outs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl p-3.5 bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">thumb_up</span>
                Highlights
              </span>
              <ul className="text-xs text-on-surface-variant space-y-1">
                {analysis.healthHighlights.map((h, i) => (
                  <li key={i}>• {h}</li>
                ))}
              </ul>
            </div>

            {analysis.watchOuts && analysis.watchOuts.length > 0 && (
              <div className="rounded-xl p-3.5 bg-rose-500/10 border border-rose-500/20 space-y-1.5">
                <span className="text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">warning</span>
                  Watch-outs
                </span>
                <ul className="text-xs text-on-surface-variant space-y-1">
                  {analysis.watchOuts.map((w, i) => (
                    <li key={i}>• {w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Transparent Uncertainty Notice */}
          <div className="rounded-xl p-3 bg-surface-container-lowest border border-outline-variant/30 text-[11px] text-on-surface-variant flex items-start gap-2 leading-relaxed">
            <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5">info</span>
            <div>
              <span className="font-semibold text-on-surface">Uncertainty & Transparency: </span>
              {analysis.uncertaintyDisclaimer}
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleSaveMeal}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-sm hover:brightness-105 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">
                {savedSuccess ? "check_circle" : "bookmark"}
              </span>
              {savedSuccess ? "Saved to History!" : "Save Meal"}
            </button>
            <button
              type="button"
              onClick={resetAll}
              className="px-4 py-2.5 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold hover:bg-surface-container-highest active:scale-95 transition-all"
            >
              Check Another Meal
            </button>
          </div>
        </div>
      )}

      {/* Recent Meal Scans snippet */}
      {!analysis && pastMeals.length > 0 && (
        <div className="pt-4 border-t border-outline-variant/30 space-y-3">
          <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
            Recently Checked Meals
          </h4>
          <div className="space-y-2">
            {pastMeals.slice(0, 3).map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setAnalysis(item.analysis);
                  setPortionScale(1.0);
                }}
                className="rounded-xl p-3 bg-surface-container-low hover:bg-surface-container border border-outline-variant/30 cursor-pointer flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <div className="font-semibold text-xs text-on-surface">{item.analysis.dishName}</div>
                  <div className="text-[10px] text-on-surface-variant">
                    {new Date(item.scannedAt).toLocaleDateString()} • ~
                    {item.analysis.nutrition.calories.average} kcal
                  </div>
                </div>
                <div className="flex items-center gap-1 text-primary text-xs font-semibold">
                  <span>View</span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
