import React, { useMemo, useState } from "react";
import type { SavedScan, UserProfile } from "../types";
import type { TranslationStrings } from "../i18n/translations";
import { countTotalAlerts, formatShortDate } from "../utils/matching";

interface HistoryScreenProps {
  history: SavedScan[];
  profile: UserProfile;
  t: TranslationStrings;
  onOpenScan: (scan: SavedScan) => void;
  onGoToScan: () => void;
}

type HistoryFilter = "all" | "food" | "cosmetic" | "other" | "alerts";

const CATEGORY_ICON: Record<string, string> = {
  food: "restaurant",
  cosmetic: "spa",
  other: "inventory_2",
};

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  history,
  profile,
  t,
  onOpenScan,
  onGoToScan,
}) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<HistoryFilter>("all");

  const counts = useMemo(() => {
    let food = 0;
    let cosmetic = 0;
    let other = 0;
    let alerts = 0;
    for (const scan of history) {
      if (scan.analysis.category === "food") food++;
      else if (scan.analysis.category === "cosmetic") cosmetic++;
      else other++;
      if (countTotalAlerts(scan.analysis, profile.avoidList) > 0) alerts++;
    }
    return { all: history.length, food, cosmetic, other, alerts };
  }, [history, profile.avoidList]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((scan) => {
      const alertCount = countTotalAlerts(scan.analysis, profile.avoidList);
      if (filter === "food" && scan.analysis.category !== "food") return false;
      if (filter === "cosmetic" && scan.analysis.category !== "cosmetic") return false;
      if (filter === "other" && scan.analysis.category !== "other") return false;
      if (filter === "alerts" && alertCount === 0) return false;

      if (!q) return true;
      const haystack = [
        scan.analysis.productName,
        scan.analysis.brand,
        ...scan.analysis.extracted.ingredients,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [history, profile.avoidList, query, filter]);

  const filterPills: { id: HistoryFilter; label: string; count: number; icon?: string }[] = [
    { id: "all", label: t.history.filterAll, count: counts.all },
    { id: "food", label: t.history.filterFood, count: counts.food, icon: "lunch_dining" },
    { id: "cosmetic", label: t.history.filterCosmetic, count: counts.cosmetic, icon: "spa" },
    ...(counts.other > 0
      ? [{ id: "other" as HistoryFilter, label: t.history.filterOther, count: counts.other, icon: "inventory_2" }]
      : []),
    { id: "alerts", label: t.history.filterAlerts, count: counts.alerts, icon: "warning" },
  ];

  return (
    <div className="flex flex-col w-full gap-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-[28px] leading-[36px] font-extrabold text-on-surface tracking-tight">
            {t.history.title}
          </h1>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed/65 text-primary text-[11px] font-semibold">
            <span className="material-symbols-outlined text-[14px]">devices</span>
            {t.history.savedLocally}
          </span>
        </div>
        <p className="text-[14px] text-on-surface-variant">{t.history.subtitle}</p>
      </div>

      {/* Empty State */}
      {history.length === 0 ? (
        <div
          className="relative overflow-hidden bg-surface-container-lowest rounded-[2rem] p-8 text-center flex flex-col items-center justify-center gap-3 shadow-[0_8px_30px_rgba(123,92,240,0.06)] mt-2"
          style={{
            backgroundImage: "radial-gradient(#d9b5ff 0.75px, transparent 0.75px)",
            backgroundSize: "14px 14px",
          }}
        >
          <div className="relative w-20 h-20 flex items-center justify-center my-1">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-secondary-fixed/60 via-primary-fixed/70 to-surface-tint/10 blur-xl" />
            <div className="relative w-16 h-16 rounded-full bg-surface-container-lowest shadow-[0_6px_20px_rgba(123,92,240,0.14)] flex items-center justify-center">
              <svg
                className="w-8 h-8 text-primary"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M4 7V4h3" />
                <path d="M20 7V4h-3" />
                <path d="M4 17v3h3" />
                <path d="M20 17v3h-3" />
                <circle cx="12" cy="12" r="3.5" />
                <path d="m15.5 15.5 2.5 2.5" />
              </svg>
            </div>
          </div>

          <div className="max-w-[270px] flex flex-col items-center gap-1">
            <h2 className="text-[18px] font-bold text-on-surface">
              {t.history.emptyTitle}
            </h2>
            <p className="text-[13px] text-on-surface-variant leading-relaxed">
              {t.history.emptySubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onGoToScan}
            className="mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary-container text-on-primary-container text-[14px] font-semibold shadow-[0_6px_20px_rgba(123,92,240,0.28)] hover:bg-primary active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">photo_camera</span>
            <span>{t.history.startScanning}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Search & Category Filters */}
          <div className="flex flex-col gap-3">
            <div className="relative w-full">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-outline">
                <span className="material-symbols-outlined text-[20px]">search</span>
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.history.searchPlaceholder}
                className="w-full pl-11 pr-10 py-3.5 bg-surface-container-lowest text-on-surface placeholder:text-outline rounded-full text-[14px] shadow-[0_4px_20px_rgba(123,92,240,0.06)] focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto py-0.5 no-scrollbar">
              {filterPills.map((pill) => {
                const isActive = filter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFilter(pill.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-semibold transition-all flex items-center gap-1.5 ${
                      isActive
                        ? "bg-primary text-on-primary shadow-[0_4px_16px_rgba(98,64,213,0.24)]"
                        : "bg-surface-container-lowest text-on-surface-variant shadow-[0_2px_12px_rgba(123,92,240,0.05)] hover:bg-surface-container-low"
                    }`}
                  >
                    {pill.icon && (
                      <span
                        className={`material-symbols-outlined text-[15px] ${
                          pill.id === "alerts" && !isActive ? "text-error" : ""
                        }`}
                      >
                        {pill.icon}
                      </span>
                    )}
                    <span>{pill.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                        isActive
                          ? "bg-white/20 text-white"
                          : pill.id === "alerts" && pill.count > 0
                            ? "bg-error-container text-on-error-container"
                            : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scan List */}
          {filtered.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-[2rem] p-7 text-center shadow-[0_6px_24px_rgba(123,92,240,0.06)] flex flex-col items-center gap-3">
              <p className="text-[14px] text-on-surface-variant">
                {t.history.noMatchesSearch}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
                className="px-4 py-2 rounded-full bg-primary-fixed text-on-primary-fixed text-[12px] font-semibold"
              >
                {t.history.clearFilters}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filtered.map((scan) => {
                const alertCount = countTotalAlerts(scan.analysis, profile.avoidList);
                return (
                  <button
                    key={scan.id}
                    type="button"
                    onClick={() => onOpenScan(scan)}
                    className="group w-full text-left bg-surface-container-lowest rounded-[1.75rem] p-3.5 flex items-center gap-3.5 shadow-[0_6px_24px_rgba(123,92,240,0.07)] hover:shadow-[0_8px_30px_rgba(123,92,240,0.14)] active:scale-[0.99] transition-all"
                  >
                    <div className="relative w-16 h-16 shrink-0 rounded-2xl overflow-hidden bg-surface-container-low flex items-center justify-center shadow-inner">
                      {scan.thumbnail ? (
                        <img
                          src={scan.thumbnail}
                          alt={scan.analysis.productName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <span className="material-symbols-outlined text-outline text-[26px]">
                          inventory_2
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <h2 className="text-[16px] font-bold text-on-surface truncate">
                        {scan.analysis.productName}
                      </h2>
                      <p className="text-[12px] text-on-surface-variant flex items-center gap-1.5 truncate mt-0.5">
                        <span className="material-symbols-outlined text-[14px]">
                          {CATEGORY_ICON[scan.analysis.category] ?? "inventory_2"}
                        </span>
                        <span>
                          {t.categories[scan.analysis.category]} ·{" "}
                          {formatShortDate(scan.scannedAt, profile.language)}
                        </span>
                      </p>

                      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                        {alertCount > 0 && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container text-[10px] font-bold">
                            <span className="material-symbols-outlined text-[12px]">
                              warning
                            </span>
                            {t.history.alertCount(alertCount)}
                          </span>
                        )}
                        {scan.analysis.brand &&
                          scan.analysis.brand.toLowerCase() !== "not visible on label" && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[10px] font-semibold truncate max-w-[160px]">
                              {scan.analysis.brand}
                            </span>
                          )}
                      </div>
                    </div>

                    <span className="material-symbols-outlined text-outline group-hover:text-primary group-hover:translate-x-0.5 transition-all text-[24px] shrink-0">
                      chevron_right
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
