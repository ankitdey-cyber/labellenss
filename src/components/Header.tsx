import React from "react";
import type { TranslationStrings } from "../i18n/translations";

interface HeaderProps {
  t: TranslationStrings;
  onProfileClick: () => void;
  onBrandClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  onProfileClick,
  onBrandClick,
}) => {
  return (
    <header className="fixed top-0 inset-x-0 z-50 pt-safe bg-gradient-to-r from-tertiary-fixed/70 via-secondary-fixed/60 to-primary-fixed/70 backdrop-blur-xl rounded-b-[2rem] shadow-[0_8px_30px_rgba(123,92,240,0.06)]">
      <div className="max-w-2xl mx-auto h-16 px-5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBrandClick}
          className="flex items-center gap-2.5 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl py-1"
        >
          {/* Crisp inline SVG LabelLens logo mark */}
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-primary to-primary-container flex items-center justify-center shadow-[0_4px_14px_rgba(98,64,213,0.3)] shrink-0">
            <svg
              className="w-5 h-5 text-white"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 8V5a1 1 0 0 1 1-1h3" />
              <path d="M20 8V5a1 1 0 0 0-1-1h-3" />
              <path d="M4 16v3a1 1 0 0 0 1 1h3" />
              <path d="M20 16v3a1 1 0 0 1-1 1h-3" />
              <circle cx="11.5" cy="11.5" r="3.2" />
              <path d="m14 14 2.5 2.5" />
            </svg>
          </div>
          <div className="flex flex-col justify-center min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[18px] font-bold text-on-surface tracking-tight leading-none whitespace-nowrap">
                {t.appName}
              </span>
              <span className="px-1.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[10px] font-bold uppercase tracking-wider leading-none shrink-0">
                AI
              </span>
            </div>
            <span className="text-[12px] text-on-surface-variant leading-tight mt-0.5 truncate">
              {t.tagline}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onProfileClick}
          aria-label={t.nav.profile}
          className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-[0_4px_14px_rgba(98,64,213,0.28)] hover:bg-primary-container active:scale-95 transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">person</span>
        </button>
      </div>
    </header>
  );
};
