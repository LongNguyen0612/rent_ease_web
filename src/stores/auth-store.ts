"use client";

import { create } from "zustand";

export interface AuthState {
  token: string | null;
  role: string | null;
  orgId: string | null;
  isAuthenticated: boolean;
  setAuth: (token: string, role: string, orgId?: string | null) => void;
  clearAuth: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  role: null,
  orgId: null,
  isAuthenticated: false,

  setAuth: (token: string, role: string, orgId?: string | null) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
      localStorage.setItem("role", role);
      if (orgId) {
        localStorage.setItem("org_id", orgId);
      } else {
        localStorage.removeItem("org_id");
      }
    }
    set({ token, role, orgId: orgId ?? null, isAuthenticated: true });
  },

  clearAuth: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("org_id");
    }
    set({ token: null, role: null, orgId: null, isAuthenticated: false });
  },

  hydrate: () => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      const role = localStorage.getItem("role");
      const orgId = localStorage.getItem("org_id");
      if (token && role) {
        set({ token, role, orgId, isAuthenticated: true });
      }
    }
  },
}));
