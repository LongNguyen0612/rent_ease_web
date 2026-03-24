"use client";

import { create } from "zustand";

export interface SidebarState {
  isCollapsed: boolean;
  isMobileOpen: boolean;
  toggleCollapsed: () => void;
  setCollapsed: (collapsed: boolean) => void;
  openMobile: () => void;
  closeMobile: () => void;
  hydrate: () => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  isCollapsed: false,
  isMobileOpen: false,

  toggleCollapsed: () =>
    set((state) => {
      const next = !state.isCollapsed;
      if (typeof window !== "undefined") {
        localStorage.setItem("sidebar_collapsed", JSON.stringify(next));
      }
      return { isCollapsed: next };
    }),

  setCollapsed: (collapsed: boolean) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("sidebar_collapsed", JSON.stringify(collapsed));
    }
    set({ isCollapsed: collapsed });
  },

  openMobile: () => set({ isMobileOpen: true }),

  closeMobile: () => set({ isMobileOpen: false }),

  hydrate: () => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("sidebar_collapsed");
      if (stored !== null) {
        set({ isCollapsed: JSON.parse(stored) });
      }
    }
  },
}));
