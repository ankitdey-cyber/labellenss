import React, { useEffect, useRef, useState } from "react";
import type { Language, UserProfile } from "../types";
import {
  SUGGESTION_INGREDIENTS,
  type TranslationStrings,
} from "../i18n/translations";

interface ProfileScreenProps {
  profile: UserProfile;
  t: TranslationStrings;
  onUpdateProfile: (next: UserProfile) => void;
}

const LANGUAGES: { id: Language; label: string }[] = [
  { id: "en", label: "English" },
  { id: "bn", label: "বাংলা" },
  { id: "hi", label: "हिन्दी" },
];

const MAX_NOTES_LENGTH = 300;

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  t,
  onUpdateProfile,
}) => {
  const [inputVal, setInputVal] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const addAvoidItem = (raw: string) => {
    const cleaned = raw.trim().toLowerCase();
    if (!cleaned) return;
    if (profile.avoidList.some((item) => item.toLowerCase() === cleaned)) {
      return;
    }
    onUpdateProfile({
      ...profile,
      avoidList: [...profile.avoidList, cleaned],
    });
  };

  const removeAvoidItem = (target: string) => {
    onUpdateProfile({
      ...profile,
      avoidList: profile.avoidList.filter((item) => item !== target),
    });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addAvoidItem(inputVal);
    setInputVal("");
  };

  const handleNotesChange = (nextNotes: string) => {
    const trimmedToMax = nextNotes.slice(0, MAX_NOTES_LENGTH);
    onUpdateProfile({ ...profile, notes: trimmedToMax });
    setSaveState("saving");
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      setSaveState("saved");
    }, 500);
  };

  return (
    <div className="flex flex-col w-full gap-5 animate-fade-in">
      {/* Profile Header Card */}
      <section className="bg-surface-container-lowest rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-primary to-primary-container flex items-center justify-center text-on-primary shadow-[0_4px_16px_rgba(98,64,213,0.3)] shrink-0">
          <span className="material-symbols-outlined text-[28px]">person</span>
        </div>
        <div className="flex flex-col min-w-0">
          <h1 className="text-[20px] font-bold text-on-surface truncate">
            {t.profile.title}
          </h1>
          <p className="text-[12px] text-on-surface-variant mt-0.5">
            {t.profile.subtitle}
          </p>
        </div>
      </section>

      {/* Explanation Language Card */}
      <section className="bg-surface-container-lowest rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed shrink-0">
            <span className="material-symbols-outlined text-[18px]">translate</span>
          </div>
          <h2 className="text-[17px] font-bold text-on-surface">
            {t.profile.languageTitle}
          </h2>
        </div>

        {/* Segmented Control: English / বাংলা / हिन्दी */}
        <div className="p-1 bg-surface-container rounded-full flex items-center gap-1">
          {LANGUAGES.map((lang) => {
            const isActive = profile.language === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => onUpdateProfile({ ...profile, language: lang.id })}
                className={`flex-1 py-2.5 rounded-full text-[14px] font-semibold transition-all text-center ${
                  isActive
                    ? "bg-primary-container text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 bg-surface-container-low p-3 rounded-2xl">
          <span className="material-symbols-outlined text-primary text-[18px] shrink-0 mt-0.5">
            info
          </span>
          <p className="text-[12px] text-on-surface-variant leading-relaxed">
            {t.profile.languageHint}
          </p>
        </div>
      </section>

      {/* Ingredients to Avoid Card */}
      <section className="bg-surface-container-lowest rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col gap-4">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-full bg-error-container flex items-center justify-center text-error shrink-0 mt-0.5">
            <span className="material-symbols-outlined material-symbols-filled text-[18px]">
              shield
            </span>
          </div>
          <div>
            <h2 className="text-[17px] font-bold text-on-surface">
              {t.profile.avoidTitle}
            </h2>
            <p className="text-[12px] text-on-surface-variant mt-0.5 leading-relaxed">
              {t.profile.avoidSubtitle}
            </p>
          </div>
        </div>

        {/* Add Ingredient Form */}
        <form onSubmit={handleAddSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[18px]">
              search
            </span>
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder={t.profile.avoidPlaceholder}
              className="w-full bg-surface-container rounded-full pl-10 pr-4 py-2.5 text-[14px] text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-high transition-colors"
            />
          </div>
          <button
            type="submit"
            className="bg-primary-container hover:bg-primary active:scale-95 text-on-primary-container text-[13px] font-semibold px-4 py-2.5 rounded-full shadow-[0_4px_14px_rgba(123,92,240,0.25)] flex items-center gap-1 transition-all shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>{t.profile.addBtn}</span>
          </button>
        </form>

        {/* Active Watch List Chips */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {t.profile.activeWatchList}
            </span>
            <span className="text-[10px] font-bold bg-error-container text-error px-2.5 py-0.5 rounded-full">
              {t.profile.activeCount(profile.avoidList.length)}
            </span>
          </div>

          {profile.avoidList.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-0.5">
              {profile.avoidList.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-error-container text-on-error-container text-[12px] font-semibold shadow-xs"
                >
                  <span className="material-symbols-outlined material-symbols-filled text-[15px] text-error">
                    warning
                  </span>
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => removeAvoidItem(item)}
                    aria-label={`Remove ${item}`}
                    className="hover:opacity-75 flex items-center justify-center p-0.5 text-error"
                  >
                    <span className="material-symbols-outlined text-[15px]">close</span>
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[12px] text-outline py-1">{t.profile.noAvoidItems}</p>
          )}
        </div>

        {/* Quick Suggestions */}
        <div className="flex flex-col gap-2 pt-2 border-t border-surface-container">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-primary text-[16px]">bolt</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {t.profile.quickSuggestions}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTION_INGREDIENTS.map((suggestion) => {
              const alreadyAdded = profile.avoidList.some(
                (item) => item.toLowerCase() === suggestion.toLowerCase()
              );
              return (
                <button
                  key={suggestion}
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() => addAvoidItem(suggestion)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all ${
                    alreadyAdded
                      ? "bg-surface-container-low text-outline opacity-60 cursor-default"
                      : "bg-surface-container hover:bg-secondary-fixed text-on-secondary-container active:scale-95"
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {alreadyAdded ? "check" : "add"}
                  </span>
                  <span>{suggestion}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Other Notes for the AI Card */}
      <section className="bg-surface-container-lowest rounded-[2rem] p-5 shadow-[0_8px_30px_rgba(123,92,240,0.06)] flex flex-col gap-3.5">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-full bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed shrink-0 mt-0.5">
            <span className="material-symbols-outlined material-symbols-filled text-[18px]">
              auto_awesome
            </span>
          </div>
          <div>
            <h2 className="text-[17px] font-bold text-on-surface">
              {t.profile.notesTitle}
            </h2>
            <p className="text-[12px] text-on-surface-variant mt-0.5 leading-relaxed">
              {t.profile.notesSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-col">
          <textarea
            rows={4}
            maxLength={MAX_NOTES_LENGTH}
            value={profile.notes}
            onChange={(e) => handleNotesChange(e.target.value)}
            placeholder={t.profile.notesPlaceholder}
            className="w-full bg-surface-container rounded-2xl p-4 text-[14px] text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-high transition-colors resize-none"
          />
          <div className="flex items-center justify-between mt-2 px-1 text-[12px] text-on-surface-variant">
            <div className="flex items-center gap-1">
              <span className="material-symbols-outlined material-symbols-filled text-[14px] text-primary">
                cloud_done
              </span>
              <span>
                {saveState === "saving" ? t.profile.saving : t.profile.savedAuto}
              </span>
            </div>
            <span className="tabular-nums">
              {profile.notes.length} / {MAX_NOTES_LENGTH}
            </span>
          </div>
        </div>
      </section>

      {/* Medical Disclaimer Card */}
      <section className="bg-surface-container-low rounded-[1.5rem] p-4 flex items-start gap-2.5 mb-2">
        <div className="w-7 h-7 rounded-full bg-surface-container-highest flex items-center justify-center text-on-surface-variant shrink-0">
          <span className="material-symbols-outlined text-[16px]">health_and_safety</span>
        </div>
        <p className="text-[12px] text-on-surface-variant leading-relaxed">
          <span className="font-bold text-on-surface">{t.profile.disclaimerTitle}</span> —{" "}
          {t.profile.disclaimerBody}
        </p>
      </section>
    </div>
  );
};
