import React, { useEffect, useMemo, useState } from "react";
import type { CompareResult, SavedScan, UserProfile } from "../types";
import type { TranslationStrings } from "../i18n/translations";
import {
  buildNutritionComparison,
  compareIngredients,
  matchesAvoidList,
} from "../utils/matching";

interface CompareScreenProps {
  history: SavedScan[];
  profile: UserProfile;
  t: TranslationStrings;
  onGoToScan: () => void;
}

export const CompareScreen: React.FC<CompareScreenProps> = ({
  history,
  profile,
  t,
  onGoToScan,
}) => {
  const [idA, setIdA] = useState<string>(() => history[0]?.id ?? "");
  const [idB, setIdB] = useState<string>(() => history[1]?.id ?? "");
  const [swappedNotice, setSwappedNotice] = useState(false);

  const [aiResult, setAiResult] = useState<CompareResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Keep selected IDs valid if history changes
  useEffect(() => {
    if (history.length < 2) {
      setIdA("");
      setIdB("");
      return;
    }
    const existsA = history.some((s) => s.id === idA);
    const existsB = history.some((s) => s.id === idB);
    let nextA = existsA ? idA : history[0].id;
    let nextB = existsB ? idB : history.find((s) => s.id !== nextA)?.id ?? history[1].id;
    if (nextA === nextB) {
      nextB = history.find((s) => s.id !== nextA)?.id ?? history[1].id;
    }
    if (nextA !== idA) setIdA(nextA);
    if (nextB !== idB) setIdB(nextB);
  }, [history, idA, idB]);

  // Reset AI comparison when product selection or language changes
  useEffect(() => {
    setAiResult(null);
    setAiError(null);
  }, [idA, idB, profile.language]);

  const scanA = useMemo(() => history.find((s) => s.id === idA), [history, idA]);
  const scanB = useMemo(() => history.find((s) => s.id === idB), [history, idB]);

  const nutritionRows = useMemo(() => {
    if (!scanA || !scanB) return [];
    return buildNutritionComparison(
      scanA.analysis.extracted.nutrition,
      scanB.analysis.extracted.nutrition
    );
  }, [scanA, scanB]);

  const ingredientDiff = useMemo(() => {
    if (!scanA || !scanB) {
      return { common: [], onlyInA: [], onlyInB: [] };
    }
    return compareIngredients(
      scanA.analysis.extracted.ingredients,
      scanB.analysis.extracted.ingredients
    );
  }, [scanA, scanB]);

  const handleSwap = () => {
    setIdA(idB);
    setIdB(idA);
    setSwappedNotice(true);
    window.setTimeout(() => setSwappedNotice(false), 1600);
  };

  const handleAskAiCompare = async () => {
    if (!scanA || !scanB) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch("/api/compare-products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productA: {
            productName: scanA.analysis.productName,
            brand: scanA.analysis.brand,
            category: scanA.analysis.category,
            extracted: scanA.analysis.extracted,
          },
          productB: {
            productName: scanB.analysis.productName,
            brand: scanB.analysis.brand,
            category: scanB.analysis.category,
            extracted: scanB.analysis.extracted,
          },
          language: profile.language,
          avoidList: profile.avoidList,
          notes: profile.notes,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Comparison request failed.");
      }
      setAiResult(data as CompareResult);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to compare products.");
    } finally {
      setAiLoading(false);
    }
  };

  if (history.length < 2) {
    return (
      <div className="flex flex-col w-full gap-5 animate-fade-in">
        <div className="flex flex-col gap-1">
          <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant mb-1">
            <span className="material-symbols-outlined text-[14px]">balance</span>
            <span className="text-[10px] font-bold uppercase tracking-wider">
              {t.compare.badge}
            </span>
          </div>
          <h1 className="text-[28px] leading-[36px] font-extrabold text-on-surface tracking-tight">
            {t.compare.title}
          </h1>
          <p className="text-[14px] text-on-surface-variant">{t.compare.subtitle}</p>
        </div>

        <div className="bg-surface-container-lowest rounded-[2rem] p-8 text-center shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-full bg-primary-fixed text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[32px]">compare_arrows</span>
          </div>
          <h2 className="text-[18px] font-bold text-on-surface max-w-xs">
            {t.compare.needMoreTitle}
          </h2>
          <p className="text-[13px] text-on-surface-variant max-w-sm leading-relaxed">
            {t.compare.needMoreSubtitle}
          </p>
          <button
            type="button"
            onClick={onGoToScan}
            className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary-container text-on-primary-container text-[14px] font-semibold shadow-[0_6px_20px_rgba(123,92,240,0.28)] hover:bg-primary active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">photo_camera</span>
            <span>{t.compare.scanNow}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-5 animate-fade-in">
      {/* Page Introduction */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between mb-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant">
            <span className="material-symbols-outlined text-[14px]">balance</span>
            <span className="text-[10px] font-bold uppercase tracking-wider">
              {t.compare.badge}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSwap}
            className="flex items-center gap-1 text-primary text-[12px] font-semibold py-1.5 px-3 rounded-full hover:bg-surface-container-low active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
            <span>{t.compare.swap}</span>
          </button>
        </div>
        <h1 className="text-[28px] leading-[36px] font-extrabold text-on-surface tracking-tight">
          {t.compare.title}
        </h1>
        <p className="text-[14px] text-on-surface-variant">{t.compare.subtitle}</p>
      </div>

      {swappedNotice && (
        <div className="self-center px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-[11px] font-semibold shadow-sm flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[14px]">check_circle</span>
          <span>{t.compare.swappedToast}</span>
        </div>
      )}

      {/* Dual Product Selector Cards + Centered VS Medallion */}
      <div className="relative grid grid-cols-2 gap-2.5 items-stretch">
        {/* Product A Selector */}
        <div className="bg-surface-container-lowest rounded-[1.75rem] p-3.5 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-primary text-[10px] font-bold">
              {t.compare.productA}
            </span>
          </div>
          {scanA && (
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 bg-surface-container-low flex items-center justify-center">
                {scanA.thumbnail ? (
                  <img
                    src={scanA.thumbnail}
                    alt={scanA.analysis.productName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="material-symbols-outlined text-outline text-[18px]">
                    inventory_2
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-on-surface truncate leading-tight">
                  {scanA.analysis.productName}
                </p>
                <p className="text-[11px] text-on-surface-variant truncate">
                  {scanA.analysis.brand}
                </p>
              </div>
            </div>
          )}
          <select
            aria-label={t.compare.productA}
            value={idA}
            onChange={(e) => setIdA(e.target.value)}
            className="w-full bg-surface-container-low rounded-xl px-2.5 py-2 text-[12px] font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 truncate"
          >
            {history.map((scan) => (
              <option key={scan.id} value={scan.id}>
                {scan.analysis.productName}
              </option>
            ))}
          </select>
        </div>

        {/* Centered VS Medallion */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-primary-container text-on-primary-container text-[10px] font-extrabold flex items-center justify-center shadow-[0_4px_16px_rgba(123,92,240,0.35)] ring-4 ring-surface pointer-events-none"
        >
          VS
        </div>

        {/* Product B Selector */}
        <div className="bg-surface-container-lowest rounded-[1.75rem] p-3.5 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-[10px] font-bold">
              {t.compare.productB}
            </span>
          </div>
          {scanB && (
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 bg-surface-container-low flex items-center justify-center">
                {scanB.thumbnail ? (
                  <img
                    src={scanB.thumbnail}
                    alt={scanB.analysis.productName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="material-symbols-outlined text-outline text-[18px]">
                    inventory_2
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-on-surface truncate leading-tight">
                  {scanB.analysis.productName}
                </p>
                <p className="text-[11px] text-on-surface-variant truncate">
                  {scanB.analysis.brand}
                </p>
              </div>
            </div>
          )}
          <select
            aria-label={t.compare.productB}
            value={idB}
            onChange={(e) => setIdB(e.target.value)}
            className="w-full bg-surface-container-low rounded-xl px-2.5 py-2 text-[12px] font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 truncate"
          >
            {history.map((scan) => (
              <option key={scan.id} value={scan.id}>
                {scan.analysis.productName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Nutrition Comparison Card */}
      {scanA && scanB && (
        <section className="bg-surface-container-lowest rounded-[2rem] p-4 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed shrink-0">
                <span className="material-symbols-outlined text-[18px]">nutrition</span>
              </div>
              <div className="min-w-0">
                <h2 className="text-[16px] font-bold text-on-surface">
                  {t.compare.nutritionTitle}
                </h2>
                <p className="text-[11px] text-on-surface-variant truncate">
                  {t.compare.nutritionSub}
                </p>
              </div>
            </div>
            {nutritionRows.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant text-[10px] font-bold shrink-0">
                {t.compare.metricsCount(nutritionRows.length)}
              </span>
            )}
          </div>

          {nutritionRows.length === 0 ? (
            <p className="text-[13px] text-outline py-3 text-center">
              {t.compare.noNutritionData}
            </p>
          ) : (
            <>
              <div className="w-full overflow-hidden rounded-2xl bg-surface">
                <div className="grid grid-cols-12 px-3 py-2.5 bg-surface-container-low text-[11px] font-bold">
                  <div className="col-span-4 text-on-surface-variant">
                    {t.compare.nutrientCol}
                  </div>
                  <div className="col-span-4 text-center text-primary truncate px-1">
                    {scanA.analysis.productName}
                  </div>
                  <div className="col-span-4 text-center text-secondary truncate px-1">
                    {scanB.analysis.productName}
                  </div>
                </div>

                {nutritionRows.map((row, idx) => (
                  <div
                    key={row.key}
                    className={`grid grid-cols-12 px-3 py-2.5 items-center text-[13px] ${
                      idx % 2 === 0
                        ? "bg-surface-container-lowest"
                        : "bg-surface-container-low/40"
                    }`}
                  >
                    <div className="col-span-4 text-on-surface font-medium pr-1 break-words">
                      {row.label}
                    </div>
                    <div
                      className={`col-span-4 text-center tabular-nums px-1 py-0.5 rounded-xl ${
                        row.higher === "A"
                          ? "font-extrabold text-on-surface bg-primary-fixed/45"
                          : "text-on-surface-variant"
                      }`}
                    >
                      {row.amountA ?? "—"}
                    </div>
                    <div
                      className={`col-span-4 text-center tabular-nums px-1 py-0.5 rounded-xl ${
                        row.higher === "B"
                          ? "font-extrabold text-on-surface bg-secondary-fixed/45"
                          : "text-on-surface-variant"
                      }`}
                    >
                      {row.amountB ?? "—"}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-1.5 mt-3">
                <span className="material-symbols-outlined text-[14px] text-outline">
                  info
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  {t.compare.boldHigherNote}
                </span>
              </div>
            </>
          )}
        </section>
      )}

      {/* Ingredient Breakdown Card (computed in code) */}
      {scanA && scanB && (
        <section className="bg-surface-container-lowest rounded-[2rem] p-4 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed shrink-0">
              <span className="material-symbols-outlined text-[18px]">stacks</span>
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-on-surface">
                {t.compare.ingredientBreakdown}
              </h2>
              <p className="text-[11px] text-on-surface-variant">
                {t.compare.ingredientBreakdownSub}
              </p>
            </div>
          </div>

          {/* Common Ingredients */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-on-surface">
                {t.compare.commonIngredients}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed">
                {t.compare.matchedCount(ingredientDiff.common.length)}
              </span>
            </div>
            {ingredientDiff.common.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {ingredientDiff.common.map((ing, i) => {
                  const isAvoid = Boolean(matchesAvoidList(ing, profile.avoidList));
                  return (
                    <span
                      key={`c-${i}`}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                        isAvoid
                          ? "bg-error-container text-error"
                          : "bg-primary-fixed/65 text-on-primary-fixed-variant"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[12px]">
                        {isAvoid ? "warning" : "done"}
                      </span>
                      {ing}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-[12px] text-outline">{t.compare.noneFound}</p>
            )}
          </div>

          {/* Only in A */}
          <div className="flex flex-col gap-2 pt-2 border-t border-surface-container">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-on-surface truncate">
                {t.compare.onlyIn(scanA.analysis.productName)}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface shrink-0">
                {t.compare.uniqueCount(ingredientDiff.onlyInA.length)}
              </span>
            </div>
            {ingredientDiff.onlyInA.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {ingredientDiff.onlyInA.map((ing, i) => {
                  const isAvoid = Boolean(matchesAvoidList(ing, profile.avoidList));
                  return (
                    <span
                      key={`a-${i}`}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                        isAvoid
                          ? "bg-error-container text-error"
                          : "bg-surface-container-low text-primary"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[12px]">
                        {isAvoid ? "warning" : "add"}
                      </span>
                      {ing}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-[12px] text-outline">{t.compare.noneFound}</p>
            )}
          </div>

          {/* Only in B */}
          <div className="flex flex-col gap-2 pt-2 border-t border-surface-container">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-bold text-on-surface truncate">
                {t.compare.onlyIn(scanB.analysis.productName)}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed shrink-0">
                {t.compare.uniqueCount(ingredientDiff.onlyInB.length)}
              </span>
            </div>
            {ingredientDiff.onlyInB.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {ingredientDiff.onlyInB.map((ing, i) => {
                  const isAvoid = Boolean(matchesAvoidList(ing, profile.avoidList));
                  return (
                    <span
                      key={`b-${i}`}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                        isAvoid
                          ? "bg-error-container text-error"
                          : "bg-secondary-fixed/60 text-on-secondary-fixed-variant"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[12px]">
                        {isAvoid ? "warning" : "add"}
                      </span>
                      {ing}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-[12px] text-outline">{t.compare.noneFound}</p>
            )}
          </div>
        </section>
      )}

      {/* Ask AI to Compare Button */}
      <button
        type="button"
        disabled={aiLoading || !scanA || !scanB}
        onClick={handleAskAiCompare}
        className="w-full py-4 px-6 rounded-full bg-primary hover:bg-primary-container disabled:opacity-65 text-on-primary font-semibold text-[15px] shadow-[0_8px_24px_rgba(123,92,240,0.3)] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
      >
        <span
          className={`material-symbols-outlined text-[20px] ${
            aiLoading ? "animate-spin" : ""
          }`}
        >
          {aiLoading ? "progress_activity" : "auto_awesome"}
        </span>
        <span>{aiLoading ? t.compare.comparingAi : t.compare.askAiButton}</span>
      </button>

      {/* AI Compare Error */}
      {aiError && (
        <div
          role="alert"
          className="rounded-2xl bg-error-container/50 p-4 flex flex-col gap-2.5"
        >
          <p className="text-[14px] font-bold text-on-error-container">
            {t.compare.aiErrorTitle}
          </p>
          <p className="text-[12px] text-on-error-container/90">{aiError}</p>
          <button
            type="button"
            onClick={handleAskAiCompare}
            className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-error text-on-error text-[12px] font-semibold"
          >
            <span className="material-symbols-outlined text-[15px]">refresh</span>
            <span>{t.compare.retry}</span>
          </button>
        </div>
      )}

      {/* AI Comparison Result Card */}
      {aiResult && (
        <section className="bg-gradient-to-br from-surface-container-low via-surface to-secondary-fixed/25 rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(123,92,240,0.08)] flex flex-col gap-3.5 border-l-[5px] border-primary-container animate-fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined material-symbols-filled text-[18px]">
                auto_awesome
              </span>
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-on-surface">
                {t.compare.aiInsightsTitle}
              </h2>
              <p className="text-[11px] text-on-surface-variant">
                {t.compare.aiInsightsSub}
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-surface-container-lowest/90 rounded-2xl shadow-xs">
            <p className="text-[14px] text-on-surface leading-relaxed">
              {aiResult.summary}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {aiResult.differences.map((diff, idx) => (
              <div
                key={`diff-${idx}`}
                className="flex items-start gap-2.5 p-3 rounded-2xl bg-surface-container-lowest/70"
              >
                <div className="w-6 h-6 rounded-full bg-primary-fixed text-primary shrink-0 flex items-center justify-center mt-0.5 text-[11px] font-extrabold">
                  {idx + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-on-surface">{diff.title}</p>
                  <p className="text-[12px] text-on-surface-variant leading-relaxed mt-0.5">
                    {diff.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
