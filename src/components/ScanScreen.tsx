import React, { useRef } from "react";
import type { SavedScan, UserProfile } from "../types";
import type { TranslationStrings } from "../i18n/translations";
import type { ProcessedLabelImage } from "../utils/image";
import { countTotalAlerts, formatShortDate } from "../utils/matching";

interface ScanScreenProps {
  t: TranslationStrings;
  profile: UserProfile;
  history: SavedScan[];
  selectedImage: ProcessedLabelImage | null;
  isAnalysing: boolean;
  error: string | null;
  onFileSelected: (file: File) => void;
  onClearImage: () => void;
  onAnalyse: () => void;
  onOpenScan: (scan: SavedScan) => void;
  onGoToHistory: () => void;
  onGoToProfile: () => void;
}

export const ScanScreen: React.FC<ScanScreenProps> = ({
  t,
  profile,
  history,
  selectedImage,
  isAnalysing,
  error,
  onFileSelected,
  onClearImage,
  onAnalyse,
  onOpenScan,
  onGoToHistory,
  onGoToProfile,
}) => {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = "";
  };

  const recentScans = history.slice(0, 3);

  return (
    <div className="flex flex-col w-full gap-6 animate-fade-in">
      {/* Hidden native inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleInputChange}
        className="hidden"
        aria-label={t.scan.useCamera}
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="hidden"
        aria-label={t.scan.uploadImage}
      />

      {/* Hero Banner Card */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-tertiary-fixed via-secondary-fixed to-primary-fixed p-6 shadow-sm">
        <div className="absolute -right-6 -bottom-8 w-36 h-36 bg-primary-container/15 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col gap-1.5">
          <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-surface-container-lowest/85 backdrop-blur-md shadow-sm">
            <span className="material-symbols-outlined material-symbols-filled text-[14px] text-primary">
              auto_awesome
            </span>
            <span className="text-[10px] font-bold text-on-surface uppercase tracking-wider">
              {t.scan.badge}
            </span>
          </div>
          <h1 className="text-[28px] leading-[36px] font-extrabold text-on-surface tracking-tight mt-1">
            {t.appName}
          </h1>
          <p className="text-[14px] leading-[20px] text-on-surface-variant max-w-md">
            {t.scan.heroSubtitle}
          </p>
        </div>
      </section>

      {/* Main Viewfinder Card */}
      <section className="flex flex-col bg-surface-container-lowest rounded-[2rem] p-4 shadow-[0_8px_30px_rgba(123,92,240,0.08)] gap-4">
        {/* Viewfinder Window */}
        <div className="relative w-full aspect-[4/3] rounded-[22px] overflow-hidden bg-inverse-surface flex items-center justify-center shadow-inner">
          {selectedImage ? (
            <img
              src={selectedImage.previewUrl}
              alt="Selected product label preview"
              className={`w-full h-full object-contain bg-inverse-surface transition-opacity duration-300 ${
                isAnalysing ? "opacity-80" : "opacity-100"
              }`}
            />
          ) : (
            <>
              {/* Subtle optical viewfinder backdrop grid */}
              <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, rgba(203,190,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(203,190,255,0.22) 1px, transparent 1px)",
                  backgroundSize: "32px 32px",
                }}
              />
              {/* Soft ambient violet glow */}
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-transparent to-secondary-container/20 pointer-events-none" />
              {/* Subtle idle laser line */}
              <div className="absolute inset-x-5 h-[2px] bg-gradient-to-r from-transparent via-primary-fixed/80 to-transparent shadow-[0_0_12px_rgba(123,92,240,0.85)]" />
              {/* Center optical focus reticle */}
              <div className="relative w-20 h-20 rounded-full border border-surface-container-lowest/35 flex items-center justify-center pointer-events-none">
                <div className="w-2.5 h-2.5 rounded-full bg-primary-fixed shadow-[0_0_10px_rgba(203,190,255,1)]" />
                <div className="absolute w-9 h-[1px] bg-surface-container-lowest/45" />
                <div className="absolute h-9 w-[1px] bg-surface-container-lowest/45" />
              </div>
            </>
          )}

          {/* Animated Purple Scanning Band while analysing */}
          {isAnalysing && (
            <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden bg-primary/10">
              <div className="animate-scan-band absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-transparent via-[#7B5CF0]/55 to-transparent flex items-center">
                <div className="w-full h-[3px] bg-primary-fixed shadow-[0_0_18px_4px_rgba(123,92,240,0.95)]" />
              </div>
              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-inverse-surface/85 backdrop-blur-md px-4 py-3 text-center shadow-lg">
                <div className="flex items-center justify-center gap-2 text-white">
                  <span className="material-symbols-outlined material-symbols-filled text-[18px] text-primary-fixed animate-spin">
                    progress_activity
                  </span>
                  <span className="text-[14px] font-bold">{t.scan.analysingTitle}</span>
                </div>
                <p className="text-[12px] text-inverse-on-surface/85 mt-0.5">
                  {t.scan.analysingSubtitle}
                </p>
              </div>
            </div>
          )}

          {/* Corner Brackets (Targeting Reticle) */}
          <div className="absolute top-4 left-4 w-7 h-7 border-t-[3px] border-l-[3px] border-surface-container-lowest rounded-tl-xl pointer-events-none z-10" />
          <div className="absolute top-4 right-4 w-7 h-7 border-t-[3px] border-r-[3px] border-surface-container-lowest rounded-tr-xl pointer-events-none z-10" />
          <div className="absolute bottom-4 left-4 w-7 h-7 border-b-[3px] border-l-[3px] border-surface-container-lowest rounded-bl-xl pointer-events-none z-10" />
          <div className="absolute bottom-4 right-4 w-7 h-7 border-b-[3px] border-r-[3px] border-surface-container-lowest rounded-br-xl pointer-events-none z-10" />

          {/* Top Bar Overlay inside Viewfinder */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between z-20">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-inverse-surface/70 backdrop-blur-md">
              <span className="material-symbols-outlined text-[14px] text-primary-fixed">
                {selectedImage ? "check_circle" : "document_scanner"}
              </span>
              <span className="text-[10px] font-bold text-inverse-on-surface uppercase tracking-wider">
                {isAnalysing
                  ? t.scan.analysingTitle
                  : selectedImage
                    ? t.scan.photoReady
                    : t.scan.liveReady}
              </span>
            </div>

            {selectedImage && !isAnalysing && (
              <button
                type="button"
                onClick={onClearImage}
                aria-label={t.scan.changePhoto}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-inverse-surface/75 hover:bg-inverse-surface text-inverse-on-surface text-[11px] font-semibold backdrop-blur-md transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]">close</span>
                <span>{t.scan.changePhoto}</span>
              </button>
            )}
          </div>
        </div>

        {/* Guidance line */}
        <div className="flex items-center gap-2 px-1 text-on-surface-variant">
          <span className="material-symbols-outlined material-symbols-filled text-[18px] text-primary shrink-0">
            center_focus_strong
          </span>
          <p className="text-[12px] leading-snug">{t.scan.viewfinderHint}</p>
        </div>

        {/* Analyse Label CTA (shown once preview image is ready) */}
        {selectedImage && (
          <button
            type="button"
            disabled={isAnalysing}
            onClick={onAnalyse}
            className="w-full py-3.5 px-6 rounded-full bg-primary-container hover:bg-primary disabled:opacity-65 text-on-primary-container font-semibold text-[15px] shadow-[0_8px_24px_rgba(123,92,240,0.34)] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined material-symbols-filled text-[20px]">
              {isAnalysing ? "hourglass_top" : "auto_awesome"}
            </span>
            <span>{isAnalysing ? t.scan.analysingTitle : t.scan.analyseLabel}</span>
          </button>
        )}

        {/* Camera & Upload Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isAnalysing}
            onClick={() => cameraInputRef.current?.click()}
            className={`flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-full font-semibold text-[14px] active:scale-[0.98] transition-all disabled:opacity-50 ${
              selectedImage
                ? "bg-surface-container text-on-surface hover:bg-surface-container-high"
                : "bg-primary-container text-on-primary-container shadow-[0_8px_24px_rgba(123,92,240,0.3)] hover:bg-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[21px]">photo_camera</span>
            <span>{t.scan.useCamera}</span>
          </button>

          <button
            type="button"
            disabled={isAnalysing}
            onClick={() => uploadInputRef.current?.click()}
            className="flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-full bg-primary-fixed hover:bg-primary-fixed-dim text-on-primary-fixed font-semibold text-[14px] active:scale-[0.98] transition-all disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[21px]">image</span>
            <span>{t.scan.uploadImage}</span>
          </button>
        </div>

        {/* Friendly Error Banner + Retry */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-error-container/50 p-4 flex flex-col gap-3"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-full bg-error text-on-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px]">error</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-on-error-container">
                  {t.scan.errorTitle}
                </p>
                <p className="text-[12px] text-on-error-container/90 mt-0.5 leading-relaxed">
                  {error}
                </p>
              </div>
            </div>
            {selectedImage && (
              <button
                type="button"
                onClick={onAnalyse}
                className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-error text-on-error text-[12px] font-semibold active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
                <span>{t.scan.retry}</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Quick Health / Allergen Radar Banner */}
      <button
        type="button"
        onClick={onGoToProfile}
        className="w-full text-left flex items-center justify-between p-4 rounded-[1.5rem] bg-surface-container-low hover:bg-surface-container transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container shrink-0">
            <span className="material-symbols-outlined material-symbols-filled text-[20px]">
              shield
            </span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[13px] font-semibold text-on-surface">
              {profile.avoidList.length > 0
                ? t.scan.allergenRadarActive
                : t.scan.allergenRadarEmpty}
            </span>
            <span className="text-[12px] text-on-surface-variant truncate">
              {profile.avoidList.length > 0
                ? `${t.scan.alertsSetFor}: ${profile.avoidList.join(", ")}`
                : t.profile.avoidSubtitle}
            </span>
          </div>
        </div>
        <span className="w-8 h-8 rounded-full bg-surface-container-lowest flex items-center justify-center text-on-surface-variant shrink-0 ml-2">
          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
        </span>
      </button>

      {/* Recent Scans (real saved scans from localStorage) */}
      {recentScans.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[20px] font-bold text-on-surface tracking-tight">
              {t.scan.recentScans}
            </h2>
            <button
              type="button"
              onClick={onGoToHistory}
              className="text-[12px] font-semibold text-primary flex items-center gap-0.5 hover:underline"
            >
              <span>{t.scan.seeAll}</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {recentScans.map((scan) => {
              const alertCount = countTotalAlerts(scan.analysis, profile.avoidList);
              return (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() => onOpenScan(scan)}
                  className="w-full text-left flex items-center gap-3.5 p-3.5 bg-surface-container-lowest rounded-[1.5rem] shadow-[0_4px_18px_rgba(123,92,240,0.06)] hover:shadow-[0_6px_24px_rgba(123,92,240,0.12)] active:scale-[0.99] transition-all"
                >
                  <div className="w-14 h-14 rounded-2xl overflow-hidden bg-surface-container shrink-0 flex items-center justify-center">
                    {scan.thumbnail ? (
                      <img
                        src={scan.thumbnail}
                        alt={scan.analysis.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="material-symbols-outlined text-outline text-[24px]">
                        inventory_2
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-semibold text-on-surface truncate">
                        {scan.analysis.productName}
                      </span>
                      <span className="text-[11px] text-outline shrink-0">
                        {formatShortDate(scan.scannedAt, profile.language)}
                      </span>
                    </div>
                    <span className="text-[12px] text-on-surface-variant truncate">
                      {scan.analysis.brand} · {t.categories[scan.analysis.category]}
                    </span>
                    {alertCount > 0 && (
                      <div className="mt-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[10px] font-bold">
                          <span className="material-symbols-outlined text-[12px]">warning</span>
                          {t.history.alertCount(alertCount)}
                        </span>
                      </div>
                    )}
                  </div>
                  <span className="material-symbols-outlined text-outline text-[20px] shrink-0">
                    chevron_right
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
