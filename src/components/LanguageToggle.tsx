"use client";

import { GlobeAltIcon } from "@heroicons/react/24/outline";
import { useLocaleStore } from "@/stores/locale-store";

export default function LanguageToggle({ className }: { className?: string }) {
  const { locale, toggleLocale } = useLocaleStore();
  const label = locale === "en" ? "VI" : "EN";

  return (
    <button
      type="button"
      onClick={toggleLocale}
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 ${className ?? ""}`}
      title={locale === "en" ? "Chuyển sang Tiếng Việt" : "Switch to English"}
    >
      <GlobeAltIcon className="h-4 w-4" />
      {label}
    </button>
  );
}
