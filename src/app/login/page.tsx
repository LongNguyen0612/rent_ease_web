"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { BuildingOffice2Icon } from "@heroicons/react/24/solid";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useLocaleStore } from "@/stores/locale-store";
import LanguageToggle from "@/components/LanguageToggle";

interface OrgInfo {
  name: string;
  slug: string;
  logo_url: string | null;
}

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, role, hydrate } = useAuthStore();
  const { t } = useLocaleStore();

  const [orgs, setOrgs] = useState<OrgInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Hydrate auth state from localStorage on mount
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Redirect if already authenticated
  const redirectByRole = useCallback(
    (r: string | null) => {
      if (r === "global") {
        router.replace("/admin");
      } else if (r === "landlord") {
        router.replace("/dashboard");
      } else if (r === "tenant") {
        router.replace("/tenant");
      }
    },
    [router],
  );

  useEffect(() => {
    if (isAuthenticated && role) {
      redirectByRole(role);
    }
  }, [isAuthenticated, role, redirectByRole]);

  // Fetch org list
  useEffect(() => {
    const fetchOrgs = async () => {
      try {
        const res = await api.get("/api/org/list");
        setOrgs(res.data);
      } catch {
        setError(t("login.failedLoadOrgs"));
      } finally {
        setLoading(false);
      }
    };
    fetchOrgs();
  }, [t]);

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="absolute right-4 top-4">
        <LanguageToggle />
      </div>
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
        {/* Header */}
        <div className="mb-6 flex flex-col items-center">
          <BuildingOffice2Icon className="h-16 w-16 text-primary-600" />
          <h1 className="mt-3 text-2xl font-bold text-primary-600">
            {t("login.selectOrg")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("login.selectOrgDesc")}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-8">
            <svg
              className="h-8 w-8 animate-spin text-primary-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
          </div>
        )}

        {/* Error */}
        {error && (
          <p className="mb-4 rounded-md bg-red-50 p-3 text-center text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Org cards */}
        {!loading && !error && orgs.length === 0 && (
          <p className="text-center text-sm text-gray-500">
            {t("login.noOrgsAvailable")}
          </p>
        )}

        {!loading && orgs.length > 0 && (
          <div className="space-y-3">
            {orgs.map((org) => (
              <button
                key={org.slug}
                onClick={() => router.push(`/${org.slug}/login`)}
                className="flex w-full items-center gap-4 rounded-lg border border-gray-200 bg-white p-4 text-left transition hover:border-primary-300 hover:bg-primary-50 hover:shadow-sm"
              >
                {org.logo_url ? (
                  <img
                    src={org.logo_url}
                    alt={org.name}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-100">
                    <BuildingOffice2Icon className="h-7 w-7 text-primary-600" />
                  </div>
                )}
                <div>
                  <p className="font-semibold text-gray-800">{org.name}</p>
                  <p className="text-sm text-gray-500">/{org.slug}/login</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
