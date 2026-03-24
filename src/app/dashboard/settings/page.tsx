"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { XMarkIcon } from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";

/* ------------------------------------------------------------------ */
/*  Validation Schema                                                   */
/* ------------------------------------------------------------------ */

const settingsSchema = z.object({
  name: z.string().min(1, "Name is required"),
  bank_account_number: z.string().min(1, "Account number is required"),
  bank_name: z.string().min(1, "Bank name is required"),
  electric_price_per_unit: z
    .number({ error: "Must be a positive number" })
    .positive("Price must be greater than 0"),
  water_price_per_unit: z
    .number({ error: "Must be a positive number" })
    .positive("Price must be greater than 0"),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

/* ------------------------------------------------------------------ */
/*  Toast                                                               */
/* ------------------------------------------------------------------ */

function Toast({
  message,
  variant = "success",
  onClose,
}: {
  message: string;
  variant?: "success" | "error";
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bg = variant === "success" ? "bg-green-600" : "bg-red-600";

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg ${bg} px-4 py-3 text-sm font-medium text-white shadow-lg`}
    >
      {message}
      <button
        type="button"
        onClick={onClose}
        className="ml-2 rounded p-0.5 hover:bg-black/10"
      >
        <XMarkIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Loading Skeleton                                                    */
/* ------------------------------------------------------------------ */

function SettingsSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-lg bg-white p-6 shadow-sm">
          <div className="mb-4 h-5 w-32 rounded bg-gray-200" />
          <div className="space-y-3">
            <div className="h-10 rounded bg-gray-200" />
            {i === 1 && <div className="h-10 rounded bg-gray-200" />}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Spinner                                                             */
/* ------------------------------------------------------------------ */

function Spinner() {
  return (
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
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                           */
/* ------------------------------------------------------------------ */

export default function SettingsPage() {
  const { t, te } = useLocaleStore();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
  });

  /* ---------- Load settings ---------- */

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/api/landlord/settings");
      const data = res.data;
      reset({
        name: data.name ?? "",
        bank_account_number: data.bank_account_number ?? "",
        bank_name: data.bank_name ?? "",
        electric_price_per_unit: data.electric_price_per_unit ?? 0,
        water_price_per_unit: data.water_price_per_unit ?? 0,
      });
    } catch {
      setToast({ message: t("settings.failedLoad"), variant: "error" });
    } finally {
      setIsLoading(false);
    }
  }, [reset]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  /* ---------- Save settings ---------- */

  const onSubmit = async (data: SettingsFormData) => {
    setIsSaving(true);
    try {
      await api.put("/api/landlord/settings", data);
      setToast({ message: t("settings.settingsSaved"), variant: "success" });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setToast({
        message: te(error.response?.data?.detail) || t("settings.failedSave"),
        variant: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  /* ---------- Render ---------- */

  if (isLoading) {
    return <SettingsSkeleton />;
  }

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* ---- Profile Card ---- */}
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">{t("settings.profileSection")}</h3>
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-gray-700"
            >
              {t("settings.name")}
            </label>
            <input
              id="name"
              type="text"
              {...register("name")}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder={t("settings.namePlaceholder")}
            />
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>
        </div>

        {/* ---- Bank Information Card ---- */}
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">
            {t("settings.bankInfo")}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="bank_account_number"
                className="block text-sm font-medium text-gray-700"
              >
                {t("settings.accountNumber")}
              </label>
              <input
                id="bank_account_number"
                type="text"
                {...register("bank_account_number")}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder={t("settings.accountNumberPlaceholder")}
              />
              {errors.bank_account_number && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.bank_account_number.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="bank_name"
                className="block text-sm font-medium text-gray-700"
              >
                {t("settings.bankName")}
              </label>
              <input
                id="bank_name"
                type="text"
                {...register("bank_name")}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder={t("settings.bankNamePlaceholder")}
              />
              {errors.bank_name && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.bank_name.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ---- Utility Prices Card ---- */}
        <div className="rounded-lg bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">
            {t("settings.utilityPrices")}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="electric_price_per_unit"
                className="block text-sm font-medium text-gray-700"
              >
                {t("settings.electricPrice")}
              </label>
              <input
                id="electric_price_per_unit"
                type="number"
                step="any"
                {...register("electric_price_per_unit", { valueAsNumber: true })}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder={t("settings.electricPlaceholder")}
              />
              {errors.electric_price_per_unit && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.electric_price_per_unit.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="water_price_per_unit"
                className="block text-sm font-medium text-gray-700"
              >
                {t("settings.waterPrice")}
              </label>
              <input
                id="water_price_per_unit"
                type="number"
                step="any"
                {...register("water_price_per_unit", { valueAsNumber: true })}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder={t("settings.waterPlaceholder")}
              />
              {errors.water_price_per_unit && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.water_price_per_unit.message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ---- Save Button ---- */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-md bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving && <Spinner />}
            {isSaving ? t("settings.savingSettings") : t("settings.saveSettings")}
          </button>
        </div>
      </form>

      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
