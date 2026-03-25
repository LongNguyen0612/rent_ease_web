"use client";

import { useEffect } from "react";
import { useLocaleStore } from "@/stores/locale-store";

export default function LocaleHydrator() {
  const hydrate = useLocaleStore((s) => s.hydrate);
  const locale = useLocaleStore((s) => s.locale);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Sync html lang attribute with locale for native browser elements (e.g. input type="month")
  useEffect(() => {
    document.documentElement.lang = locale === "vi" ? "vi" : "en";
  }, [locale]);

  return null;
}
