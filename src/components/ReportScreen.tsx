import React, { useState } from "react";
import type { ConcernLevel, SavedScan, UserProfile } from "../types";
import type { TranslationStrings } from "../i18n/translations";
import {
  findExactAvoidMatches,
  formatShortDate,
  matchesAvoidList,
} from "../utils/matching";

interface ReportScreenProps {
  scan: SavedScan;
  fullPreviewUrl?: string | null;
  profile: UserProfile;
  t: TranslationStrings;
  onBack: () => void;
  onDelete: (id: string) => void;
}

const CONCERN_STYLES: Record<ConcernLevel, string> = {
  none: "bg-emerald-100 text-emerald-800",
  low: "bg-sky-100 text-sky-800",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-red-100 text-red-800",
};

const CATEGORY_ICON: Record<string, string> = {
  food: "restaurant",
  cosmetic: "spa",
  other: "inventory_2",
};

function isMissingValue(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim().toLowerCase();
  return !trimmed || trimmed === "not visible on label" || trimmed === "unknown";
}

export const ReportScreen: React.FC<ReportScreenProps> = ({
  scan,
  fullPreviewUrl,
  profile,
  t,
  onBack,
  onDelete,
}) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const { analysis } = scan;
  const { extracted } = analysis;
  const imageSrc = fullPreviewUrl || scan.thumbnail;

  const hasAvoidList = profile.avoidList.length > 0;
  const exactMatches = hasAvoidList
    ? findExactAvoidMatches(analysis, profile.avoidList)
    : [];
  const aiAlerts = analysis.personalAlerts ?? [];
  const showAlertsCard = hasAvoidList || aiAlerts.length > 0;
  const hasAnyAlert = exactMatches.length > 0 || aiAlerts.length > 0;

  const topNutrition = extracted.nutrition.slice(0, 4);
  const remainingNutrition = extracted.nutrition.slice(4);

  return (
    <div className="flex flex-col w-full gap-5 animate-fade-in">
      {/* Top Action Utility Bar: Back & Delete */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 pl-3 pr-4 h-10 rounded-full bg-surface-container-lowest shadow-[0_4px_16px_rgba(123,92,240,0.08)] text-on-surface hover:bg-surface-container text-[13px] font-semibold transition-colors active:scale-95"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back_ios_new</span>
          <span>{t.report.back}</span>
        </button>

        {confirmingDelete ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="px-3.5 py-2 rounded-full bg-surface-container text-on-surface-variant text-[12px] font-semibold"
            >
              {t.report.cancel}
            </button>
            <button
              type="button"
              onClick={() => onDelete(scan.id)}
              className="px-3.5 py-2 rounded-full bg-error text-on-error text-[12px] font-semibold shadow-sm active:scale-95 transition-transform"
            >
              {t.report.confirmDelete}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="px-4 h-10 rounded-full bg-error-container/45 hover:bg-error-container text-error text-[12px] font-semibold flex items-center gap-1.5 transition-all active:scale-95"
          >
            <span className="material-symbols-outlined text-[16px]">delete</span>
            <span>{t.report.delete}</span>
          </button>
        )}
      </div>

      {/* Product Overview Card */}
      <div className="relative">
        <div className="absolute -top-8 -right-4 w-44 h-44 bg-secondary-fixed/50 rounded-full blur-3xl pointer-events-none -z-10" />
        <section className="bg-surface-container-lowest rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-bl from-primary-fixed/40 to-transparent pointer-events-none rounded-tr-[2rem]" />

          <div className="flex items-center gap-4 relative z-10">
            <div className="shrink-0 w-[84px] h-[84px] rounded-2xl overflow-hidden bg-surface-container shadow-sm flex items-center justify-center">
              {imageSrc ? (
                <img
                  src={imageSrc}
                  alt={analysis.productName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="material-symbols-outlined text-outline text-[32px]">
                  inventory_2
                </span>
              )}
            </div>

            <div className="flex flex-col min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container text-secondary text-[10px] font-bold uppercase tracking-wide">
                  <span className="material-symbols-outlined text-[12px] text-secondary">
                    {CATEGORY_ICON[analysis.category] ?? "inventory_2"}
                  </span>
                  {t.categories[analysis.category]}
                </span>
                <span className="text-[11px] text-outline">
                  {formatShortDate(scan.scannedAt, profile.language)}
                </span>
              </div>
              <h1 className="text-[20px] leading-[26px] font-bold text-on-surface tracking-tight break-words">
                {analysis.productName}
              </h1>
              <p className="text-[12px] text-outline mt-0.5 truncate">
                {!isMissingValue(analysis.brand) ? analysis.brand : t.report.notVisible}
                {!isMissingValue(extracted.servingSize)
                  ? ` · ${extracted.servingSize}`
                  : ""}
              </p>
            </div>
          </div>

          <p className="text-[14px] leading-[22px] text-on-surface-variant relative z-10">
            {analysis.summary}
          </p>
        </section>
      </div>

      {/* (a) "Your alerts" Card */}
      {showAlertsCard && (
        <section
          className={`rounded-[2rem] p-5 shadow-sm flex flex-col gap-3 ${
            hasAnyAlert
              ? "bg-error-container/35 shadow-[0_6px_24px_rgba(186,26,26,0.07)]"
              : "bg-emerald-50 border border-emerald-200/70"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                hasAnyAlert
                  ? "bg-error text-on-error"
                  : "bg-emerald-600 text-white"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {hasAnyAlert ? "notifications_active" : "verified"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h2
                className={`text-[15px] font-bold ${
                  hasAnyAlert ? "text-on-error-container" : "text-emerald-900"
                }`}
              >
                {hasAnyAlert ? t.report.yourAlerts : t.report.noAlertsFound}
              </h2>
              {!hasAnyAlert && (
                <p className="text-[12px] text-emerald-700 mt-0.5">
                  {t.report.noAlertsSub}
                </p>
              )}
            </div>
          </div>

          {hasAnyAlert && (
            <div className="flex flex-col gap-2.5">
              {/* Exact text matches computed in code */}
              {exactMatches.map((match, idx) => (
                <div
                  key={`exact-${idx}`}
                  className="bg-surface-container-lowest/90 rounded-2xl p-3.5 flex items-start justify-between gap-3 shadow-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[14px] font-bold text-on-error-container">
                        {match.matchedText}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-error-container text-error text-[10px] font-bold">
                        {match.avoidTerm}
                      </span>
                    </div>
                    <p className="text-[12px] text-on-surface-variant mt-1">
                      {t.report.exactMatchLabel} ({t.report.exactMatchFoundIn})
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-error text-on-error text-[10px] font-bold shrink-0">
                    {t.severities.high}
                  </span>
                </div>
              ))}

              {/* AI-flagged alerts (synonyms / notes) */}
              {aiAlerts.map((alert, idx) => (
                <div
                  key={`ai-${idx}`}
                  className="bg-surface-container-lowest/90 rounded-2xl p-3.5 flex items-start justify-between gap-3 shadow-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[14px] font-bold text-on-surface">
                        {alert.ingredient}
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[10px] font-bold">
                        <span className="material-symbols-outlined material-symbols-filled text-[11px]">
                          auto_awesome
                        </span>
                        {t.report.aiFlaggedBadge}
                      </span>
                    </div>
                    <p className="text-[12px] text-on-surface-variant mt-1 leading-relaxed">
                      {alert.reason}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      alert.severity === "high"
                        ? "bg-error text-on-error"
                        : alert.severity === "medium"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-sky-100 text-sky-800"
                    }`}
                  >
                    {t.severities[alert.severity] ?? alert.severity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* (b) Section with GREEN left border: "From the label" */}
      <section className="flex flex-col gap-5 bg-surface-container-lowest rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(123,92,240,0.05)] border-l-[5px] border-emerald-500">
        <div>
          <h2 className="text-[18px] font-bold text-on-surface tracking-tight">
            {t.report.fromTheLabel}
          </h2>
          <p className="text-[12px] text-outline mt-0.5">{t.report.fromTheLabelSub}</p>
        </div>

        {/* Serving Size */}
        {!isMissingValue(extracted.servingSize) && (
          <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[12px] font-semibold">
            <span className="material-symbols-outlined text-[15px]">scale</span>
            <span>
              {t.report.servingSize}: {extracted.servingSize}
            </span>
          </div>
        )}

        {/* Nutrition Facts: first 4 in stat row + table for remaining */}
        {extracted.nutrition.length > 0 && (
          <div className="flex flex-col gap-3">
            <span className="text-[12px] font-semibold text-on-surface-variant">
              {t.report.nutritionFacts}
            </span>

            <div className="bg-surface-container-low rounded-2xl p-4">
              <div
                className={`grid gap-3 text-center ${
                  topNutrition.length === 1
                    ? "grid-cols-1"
                    : topNutrition.length === 2
                      ? "grid-cols-2"
                      : topNutrition.length === 3
                        ? "grid-cols-3"
                        : "grid-cols-2 sm:grid-cols-4"
                }`}
              >
                {topNutrition.map((item, idx) => (
                  <div key={`nut-top-${idx}`} className="flex flex-col items-center">
                    <span className="text-[17px] font-bold text-on-surface tabular-nums">
                      {item.amount}
                    </span>
                    <span className="text-[11px] font-semibold text-outline mt-0.5 line-clamp-2">
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {remainingNutrition.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-surface-container">
                <div className="grid grid-cols-12 px-3.5 py-2 bg-surface-container-low text-[11px] font-bold text-on-surface-variant">
                  <div className="col-span-7">{t.report.nutrientCol}</div>
                  <div className="col-span-5 text-right">{t.report.amountCol}</div>
                </div>
                {remainingNutrition.map((item, idx) => (
                  <div
                    key={`nut-rest-${idx}`}
                    className={`grid grid-cols-12 px-3.5 py-2 text-[13px] ${
                      idx % 2 === 0
                        ? "bg-surface-container-lowest"
                        : "bg-surface-container-low/40"
                    }`}
                  >
                    <div className="col-span-7 text-on-surface">{item.name}</div>
                    <div className="col-span-5 text-right font-semibold text-on-surface-variant tabular-nums">
                      {item.amount}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Ingredient Chips (red if matching user's avoid list) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-on-surface-variant">
              {t.report.ingredientsLabel} ({extracted.ingredients.length})
            </span>
            {extracted.ingredients.length > 0 && (
              <span className="text-[11px] font-semibold text-primary">
                {t.report.byDescendingWeight}
              </span>
            )}
          </div>

          {extracted.ingredients.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {extracted.ingredients.map((ing, idx) => {
                const isFlagged = Boolean(matchesAvoidList(ing, profile.avoidList));
                return (
                  <span
                    key={`ing-${idx}`}
                    className={`px-3 py-1.5 rounded-full text-[12px] inline-flex items-center gap-1 ${
                      isFlagged
                        ? "bg-error-container text-error font-bold shadow-xs"
                        : "bg-primary-fixed text-on-primary-fixed font-medium"
                    }`}
                  >
                    {isFlagged && (
                      <span className="material-symbols-outlined text-[14px]">warning</span>
                    )}
                    <span>{ing}</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="text-[13px] text-outline italic">{t.report.notVisible}</p>
          )}
        </div>

        {/* Allergen Chips */}
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-on-surface-variant">
            {t.report.allergensLabel}
          </span>
          {extracted.allergens.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {extracted.allergens.map((allergen, idx) => {
                const isAvoid = Boolean(matchesAvoidList(allergen, profile.avoidList));
                return (
                  <span
                    key={`all-${idx}`}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 ${
                      isAvoid
                        ? "bg-error text-on-error"
                        : "bg-error-container/65 text-on-error-container"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">warning</span>
                    <span>{allergen}</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="text-[13px] text-outline">{t.report.notVisible}</p>
          )}
        </div>

        {/* Warnings */}
        {extracted.warnings.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-on-surface-variant">
              {t.report.warningsLabel}
            </span>
            <ul className="flex flex-col gap-1.5">
              {extracted.warnings.map((w, idx) => (
                <li
                  key={`warn-${idx}`}
                  className="text-[13px] text-on-surface-variant bg-amber-50/80 text-amber-950 rounded-xl px-3 py-2 flex items-start gap-2"
                >
                  <span className="material-symbols-outlined text-[16px] text-amber-700 shrink-0 mt-0.5">
                    info
                  </span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Manufacturer */}
        <div className="pt-2 border-t border-surface-container flex items-start justify-between gap-3 text-[12px]">
          <span className="font-semibold text-on-surface-variant shrink-0">
            {t.report.manufacturerLabel}
          </span>
          <span className="text-on-surface text-right">
            {!isMissingValue(extracted.manufacturer)
              ? extracted.manufacturer
              : t.report.notVisible}
          </span>
        </div>
      </section>

      {/* (c) Section with PURPLE left border: "✦ AI explanation" */}
      <section className="flex flex-col gap-4 bg-surface-container-lowest rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(123,92,240,0.06)] border-l-[5px] border-primary-container">
        <div>
          <h2 className="text-[18px] font-bold text-primary tracking-tight">
            {t.report.aiExplanation}
          </h2>
          <p className="text-[12px] text-outline mt-0.5">{t.report.aiExplanationSub}</p>
        </div>

        {/* Ingredient Insight Cards */}
        {analysis.ingredientInsights.length > 0 && (
          <div className="flex flex-col gap-3">
            {analysis.ingredientInsights.map((insight, idx) => (
              <div
                key={`insight-${idx}`}
                className="bg-surface-container-low rounded-2xl p-4 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[16px] font-bold text-on-surface">
                    {insight.name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      CONCERN_STYLES[insight.concern] ?? CONCERN_STYLES.low
                    }`}
                  >
                    {t.concerns[insight.concern] ?? insight.concern}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-primary">
                  <span className="material-symbols-outlined text-[15px]">science</span>
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    {insight.purpose || t.report.whatItDoes}
                  </span>
                </div>

                <p className="text-[14px] leading-snug text-on-surface-variant mt-0.5">
                  {insight.explanation}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Nutrition Notes */}
        {analysis.nutritionNotes.length > 0 && (
          <div className="flex flex-col gap-2 pt-2 border-t border-surface-container">
            <span className="text-[13px] font-bold text-on-surface">
              {t.report.nutritionNotes}
            </span>
            <ul className="flex flex-col gap-2">
              {analysis.nutritionNotes.map((note, idx) => (
                <li
                  key={`note-${idx}`}
                  className="flex items-start gap-2 text-[13px] text-on-surface-variant leading-relaxed"
                >
                  <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5">
                    check_circle
                  </span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* (d) Label Readability Note */}
      {analysis.labelReadability && (
        <div className="rounded-2xl bg-surface-container-low px-4 py-3 flex items-start gap-2.5">
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5">
            visibility
          </span>
          <div className="text-[12px] text-on-surface-variant leading-relaxed">
            <span className="font-bold text-on-surface">{t.report.readabilityTitle}: </span>
            {analysis.labelReadability}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="rounded-2xl bg-surface-container px-4 py-3 flex items-center gap-2.5 mb-2">
        <span className="material-symbols-outlined text-[18px] text-outline shrink-0">
          verified_user
        </span>
        <p className="text-[12px] text-outline leading-snug">{t.report.disclaimer}</p>
      </div>
    </div>
  );
};
