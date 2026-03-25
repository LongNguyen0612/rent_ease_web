"use client";

import { create } from "zustand";
import en from "@/messages/en.json";
import vi from "@/messages/vi.json";

type Locale = "en" | "vi";

type Messages = typeof en;

const messages: Record<Locale, Messages> = { en, vi };

function getNestedValue(obj: unknown, path: string): string | undefined {
  const keys = path.split(".");
  let current: unknown = obj;
  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === "string" ? current : undefined;
}

export interface LocaleState {
  locale: Locale;
  t: (key: string, params?: Record<string, string | number>) => string;
  te: (errorMsg: string | undefined) => string | undefined;
  n: (value: number | string) => string;
  toggleLocale: () => void;
  setLocale: (locale: Locale) => void;
  hydrate: () => void;
}

export const useLocaleStore = create<LocaleState>((set, get) => ({
  locale: "en",

  t: (key: string, params?: Record<string, string | number>): string => {
    const { locale } = get();
    let value = getNestedValue(messages[locale], key);
    if (value === undefined) {
      // Fallback to English
      value = getNestedValue(messages.en, key);
    }
    if (value === undefined) {
      return key;
    }
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        value = value.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      }
    }
    return value;
  },

  te: (errorMsg: string | undefined): string | undefined => {
    if (!errorMsg) return undefined;
    const { locale } = get();
    const translated = getNestedValue(messages[locale], `errors.${errorMsg}`);
    return translated ?? errorMsg;
  },

  n: (value: number | string): string => {
    const { locale } = get();
    const numLocale = locale === "vi" ? "vi-VN" : "en-US";
    return Number(value).toLocaleString(numLocale);
  },

  toggleLocale: () => {
    const next = get().locale === "en" ? "vi" : "en";
    if (typeof window !== "undefined") {
      localStorage.setItem("locale", next);
    }
    set({ locale: next });
  },

  setLocale: (locale: Locale) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("locale", locale);
    }
    set({ locale });
  },

  hydrate: () => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("locale");
      if (stored === "en" || stored === "vi") {
        set({ locale: stored });
      }
    }
  },
}));
