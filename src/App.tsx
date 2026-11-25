import { useCallback, useEffect, useState } from "react";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { ScanScreen } from "./components/ScanScreen";
import { ReportScreen } from "./components/ReportScreen";
import { HistoryScreen } from "./components/HistoryScreen";
import { CompareScreen } from "./components/CompareScreen";
import { ProfileScreen } from "./components/ProfileScreen";
import { NutritionScreen } from "./components/NutritionScreen";
import { TRANSLATIONS } from "./i18n/translations";
import type { LabelAnalysis, SavedScan, TabId, UserProfile } from "./types";
import { loadHistory, loadProfile, saveHistory, saveProfile } from "./utils/storage";
import { processLabelImage, type ProcessedLabelImage } from "./utils/image";

function createScanId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `scan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [history, setHistory] = useState<SavedScan[]>(() => loadHistory());
  const [activeTab, setActiveTab] = useState<TabId>("scan");

  // Active report detail view
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [activeReportPreviewUrl, setActiveReportPreviewUrl] = useState<string | null>(
    null
  );
  const [reportReturnTab, setReportReturnTab] = useState<TabId>("scan");

  // Scan screen state
  const [selectedImage, setSelectedImage] = useState<ProcessedLabelImage | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const t = TRANSLATIONS[profile.language];

  useEffect(() => {
    document.documentElement.lang = profile.language;
  }, [profile.language]);

  const handleUpdateProfile = useCallback((next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  const handleSelectTab = useCallback((tab: TabId) => {
    setActiveReportId(null);
    setActiveReportPreviewUrl(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleOpenScan = useCallback(
    (scan: SavedScan, fullPreview?: string | null) => {
      setReportReturnTab(activeTab);
      setActiveReportId(scan.id);
      setActiveReportPreviewUrl(fullPreview ?? null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [activeTab]
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      setScanError(null);
      try {
        const processed = await processLabelImage(file);
        setSelectedImage(processed);
      } catch {
        setScanError(t.scan.imageReadError);
      }
    },
    [t.scan.imageReadError]
  );

  const handleClearImage = useCallback(() => {
    setSelectedImage(null);
    setScanError(null);
  }, []);

  const handleAnalyse = useCallback(async () => {
    if (!selectedImage || isAnalysing) return;
    setIsAnalysing(true);
    setScanError(null);

    try {
      const response = await fetch("/api/analyze-label", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mimeType,
          language: profile.language,
          avoidList: profile.avoidList,
          notes: profile.notes,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not analyse the label. Please try again.");
      }

      const analysis = data as LabelAnalysis;
      const newScan: SavedScan = {
        id: createScanId(),
        scannedAt: new Date().toISOString(),
        thumbnail: selectedImage.thumbnailUrl,
        language: profile.language,
        analysis,
      };

      const nextHistory = [newScan, ...history].slice(0, 30);
      setHistory(nextHistory);
      saveHistory(nextHistory);

      const previewForReport = selectedImage.previewUrl;
      setSelectedImage(null);
      setReportReturnTab("scan");
      setActiveReportId(newScan.id);
      setActiveReportPreviewUrl(previewForReport);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : "Something went wrong while analysing this label."
      );
    } finally {
      setIsAnalysing(false);
    }
  }, [selectedImage, isAnalysing, profile, history]);

  const handleDeleteScan = useCallback(
    (id: string) => {
      const nextHistory = history.filter((item) => item.id !== id);
      setHistory(nextHistory);
      saveHistory(nextHistory);
      setActiveReportId(null);
      setActiveReportPreviewUrl(null);
      setActiveTab(reportReturnTab);
    },
    [history, reportReturnTab]
  );

  const activeReport = activeReportId
    ? history.find((item) => item.id === activeReportId) ?? null
    : null;

  return (
    <div className="min-h-dvh flex flex-col bg-surface text-on-surface">
      <Header
        t={t}
        onProfileClick={() => handleSelectTab("profile")}
        onBrandClick={() => handleSelectTab("scan")}
      />

      <main className="flex-1 w-full max-w-2xl mx-auto px-5 pt-22 pb-28">
        {activeReport ? (
          <ReportScreen
            scan={activeReport}
            fullPreviewUrl={activeReportPreviewUrl}
            profile={profile}
            t={t}
            onBack={() => {
              setActiveReportId(null);
              setActiveReportPreviewUrl(null);
              setActiveTab(reportReturnTab);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onDelete={handleDeleteScan}
          />
        ) : activeTab === "scan" ? (
          <ScanScreen
            t={t}
            profile={profile}
            history={history}
            selectedImage={selectedImage}
            isAnalysing={isAnalysing}
            error={scanError}
            onFileSelected={handleFileSelected}
            onClearImage={handleClearImage}
            onAnalyse={handleAnalyse}
            onOpenScan={(scan) => handleOpenScan(scan)}
            onGoToHistory={() => handleSelectTab("history")}
            onGoToProfile={() => handleSelectTab("profile")}
          />
        ) : activeTab === "nutrition" ? (
          <NutritionScreen profile={profile} t={t} />
        ) : activeTab === "history" ? (
          <HistoryScreen
            history={history}
            profile={profile}
            t={t}
            onOpenScan={(scan) => handleOpenScan(scan)}
            onGoToScan={() => handleSelectTab("scan")}
          />
        ) : activeTab === "compare" ? (
          <CompareScreen
            history={history}
            profile={profile}
            t={t}
            onGoToScan={() => handleSelectTab("scan")}
          />
        ) : (
          <ProfileScreen
            profile={profile}
            t={t}
            onUpdateProfile={handleUpdateProfile}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeReport ? reportReturnTab : activeTab}
        onSelectTab={handleSelectTab}
        t={t}
      />
    </div>
  );
}
