"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  UserCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useLocaleStore } from "@/stores/locale-store";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface TenantProfile {
  id: string;
  phone_number: string;
  name: string | null;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function TenantProfilePage() {
  const router = useRouter();
  const { clearAuth } = useAuthStore();
  const { t } = useLocaleStore();

  const [profile, setProfile] = useState<TenantProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Name edit
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Delete flow
  const [showDeleteConfirm1, setShowDeleteConfirm1] = useState(false);
  const [showDeleteConfirm2, setShowDeleteConfirm2] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get<TenantProfile>("/api/tenants/me");
        setProfile(res.data);
        setName(res.data.name ?? "");
      } catch {
        setError(t("profile.failedLoad"));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleUpdateName = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await api.put<TenantProfile>("/api/tenants/me", { name });
      setProfile(res.data);
      setSaveMessage(t("profile.nameUpdated"));
    } catch {
      setSaveMessage(t("profile.failedUpdate"));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = useCallback(async () => {
    setDeleting(true);
    try {
      await api.delete("/api/tenants/me");
      clearAuth();
      router.replace("/login");
    } catch {
      setDeleting(false);
      setShowDeleteConfirm2(false);
      setShowDeleteConfirm1(false);
    }
  }, [clearAuth, router]);

  if (loading) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <div className="h-32 animate-pulse rounded-lg bg-gray-200" />
        <div className="h-48 animate-pulse rounded-lg bg-gray-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h2 className="text-lg font-semibold text-gray-800">
        <UserCircleIcon className="mr-2 inline h-5 w-5 text-primary-500" />
        {t("profile.title")}
      </h2>

      {/* Profile Card */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        {/* Phone (read-only) */}
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-gray-500">
            {t("profile.phoneNumber")}
          </label>
          <input
            type="text"
            value={profile?.phone_number ?? ""}
            readOnly
            className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-sm text-gray-700 ring-1 ring-inset ring-gray-200"
          />
        </div>

        {/* Name (editable) */}
        <div className="mb-4">
          <label
            htmlFor="tenant-name"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t("profile.nameLabel")}
          </label>
          <input
            id="tenant-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("profile.namePlaceholder")}
            className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
          />
        </div>

        {saveMessage && (
          <p
            className={`mb-3 text-sm ${
              saveMessage.includes("success")
                ? "text-green-600"
                : "text-red-600"
            }`}
          >
            {saveMessage}
          </p>
        )}

        <button
          onClick={handleUpdateName}
          disabled={saving}
          className="flex w-full items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <svg
              className="h-5 w-5 animate-spin text-white"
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
          ) : (
            t("profile.updateName")
          )}
        </button>
      </div>

      {/* Danger Zone */}
      <div className="rounded-xl bg-red-50 p-6 shadow-sm">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-800">
          <ExclamationTriangleIcon className="h-5 w-5" />
          {t("profile.dangerZone")}
        </h3>
        <p className="mb-4 text-xs text-red-700">
          {t("profile.dangerDesc")}
        </p>

        {!showDeleteConfirm1 && !showDeleteConfirm2 && (
          <button
            onClick={() => setShowDeleteConfirm1(true)}
            className="rounded-lg border-0 bg-white px-4 py-2 text-sm font-semibold text-red-600 ring-1 ring-inset ring-red-200 transition hover:bg-red-50"
          >
            {t("profile.deleteAccount")}
          </button>
        )}

        {/* First confirmation */}
        {showDeleteConfirm1 && !showDeleteConfirm2 && (
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="mb-3 text-sm text-red-700">
              {t("profile.deleteConfirm1")}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowDeleteConfirm2(true)}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                {t("profile.yesImSure")}
              </button>
              <button
                onClick={() => setShowDeleteConfirm1(false)}
                className="rounded-lg border-0 ring-1 ring-inset ring-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                {t("profile.cancel")}
              </button>
            </div>
          </div>
        )}

        {/* Second (final) confirmation */}
        {showDeleteConfirm2 && (
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="mb-3 text-sm font-semibold text-red-700">
              {t("profile.finalConfirm")}
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? (
                  <svg
                    className="h-4 w-4 animate-spin"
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
                ) : null}
                {t("profile.deletePermanently")}
              </button>
              <button
                onClick={() => {
                  setShowDeleteConfirm2(false);
                  setShowDeleteConfirm1(false);
                }}
                disabled={deleting}
                className="rounded-lg border-0 ring-1 ring-inset ring-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
              >
                {t("profile.cancel")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
