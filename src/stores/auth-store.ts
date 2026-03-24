"use client";

import { create } from "zustand";

export interface AuthState {
  token: string | null;
  role: string | null;
  isAuthenticated: boolean;
  setAuth: (token: string, role: string) => void;
  clearAuth: () => void;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  role: null,
  isAuthenticated: false,

  setAuth: (token: string, role: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
      localStorage.setItem("role", role);
    }
    set({ token, role, isAuthenticated: true });
  },

  clearAuth: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
    }
    set({ token: null, role: null, isAuthenticated: false });
  },

  hydrate: () => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      const role = localStorage.getItem("role");
      if (token && role) {
        set({ token, role, isAuthenticated: true });
      }
    }
  },
}));
