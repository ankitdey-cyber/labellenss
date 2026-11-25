import React from "react";
import type { TabId } from "../types";
import type { TranslationStrings } from "../i18n/translations";

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  t: TranslationStrings;
}

const NAV_ITEMS: { id: TabId; icon: string; key: keyof TranslationStrings["nav"] }[] = [
  { id: "scan", icon: "photo_camera", key: "scan" },
  { id: "nutrition", icon: "restaurant", key: "nutrition" },
  { id: "compare", icon: "compare_arrows", key: "compare" },
  { id: "history", icon: "history", key: "history" },
  { id: "profile", icon: "account_circle", key: "profile" },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  t,
}) => {
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 inset-x-0 z-50 pb-safe px-5 mb-3 pointer-events-none"
    >
      <div className="pointer-events-auto max-w-md mx-auto h-16 rounded-full bg-surface-container-lowest/92 backdrop-blur-xl shadow-[0_8px_30px_rgba(123,92,240,0.14)] flex items-center justify-around px-2">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center min-w-[52px] h-12 rounded-full transition-colors duration-200 ${
                isActive
                  ? "text-primary-container font-semibold"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span
                className={`material-symbols-outlined text-[24px] leading-none ${
                  isActive ? "material-symbols-filled" : ""
                }`}
              >
                {item.icon}
              </span>
              <span className="text-[10px] font-bold tracking-wide mt-0.5 leading-none whitespace-nowrap">
                {t.nav[item.key]}
              </span>
              {isActive && (
                <span className="absolute -bottom-0.5 w-1.5 h-1.5 rounded-full bg-primary-container shadow-[0_0_8px_#7B5CF0]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
