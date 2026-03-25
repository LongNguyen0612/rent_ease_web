"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { HomeModernIcon } from "@heroicons/react/24/solid";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useLocaleStore } from "@/stores/locale-store";
import LanguageToggle from "@/components/LanguageToggle";

const phoneSchema = z.object({
  phone_number: z
    .string()
    .min(1, "Phone number is required")
    .regex(
      /^(0\d{9}|\+84\d{9})$/,
      "Enter a valid Vietnamese phone number",
    ),
});

type PhoneFormData = z.infer<typeof phoneSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, role, hydrate } = useAuthStore();
  const { t, te } = useLocaleStore();

  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const redirectByRole = useCallback(
    (r: string | null) => {
      if (r === "global") router.replace("/admin");
      else if (r === "landlord") router.replace("/dashboard");
      else if (r === "tenant") router.replace("/tenant");
    },
    [router],
  );

  useEffect(() => {
    if (isAuthenticated && role) {
      redirectByRole(role);
    }
  }, [isAuthenticated, role, redirectByRole]);

  const phoneForm = useForm<PhoneFormData>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone_number: "" },
  });

  const handleCheckPhone = async (data: PhoneFormData) => {
    setApiError(null);
    setIsLoading(true);
    try {
      const res = await api.post("/api/auth/check-phone", {
        phone_number: data.phone_number,
      });
      const { exists, role: userRole, org_slug } = res.data;

      if (!exists) {
        setApiError(t("login.phoneNotFound"));
        return;
      }

      // Global admin → redirect to /admin/login with phone pre-filled
      if (userRole === "global") {
        router.push(`/admin/login?phone=${encodeURIComponent(data.phone_number)}`);
        return;
      }

      // Landlord or tenant → redirect to /{org_slug}/login with phone pre-filled
      if (org_slug) {
        router.push(`/${org_slug}/login?phone=${encodeURIComponent(data.phone_number)}`);
      } else {
        setApiError(t("login.noOrgAssigned"));
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        te(error.response?.data?.detail) || t("login.phoneNotFound"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const spinner = (
    <svg
      className="h-5 w-5 animate-spin text-white"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="absolute right-4 top-4"><LanguageToggle /></div>
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
        {/* Logo */}
        <div className="mb-6 flex flex-col items-center">
          <HomeModernIcon className="h-16 w-16 text-primary-500" />
          <h1 className="mt-3 text-2xl font-bold text-primary-600">
            RoomPilot
          </h1>
          <p className="mt-1 text-center text-sm text-gray-500">
            {t("login.enterPhoneToStart")}
          </p>
        </div>

        {/* Error */}
        {apiError && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-center text-sm text-red-600">
            {apiError}
          </p>
        )}

        {/* Phone form */}
        <form onSubmit={phoneForm.handleSubmit(handleCheckPhone)}>
          <div className="mb-4">
            <label
              htmlFor="phone_number"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              {t("login.phoneLabel")}
            </label>
            <input
              id="phone_number"
              type="tel"
              placeholder="0912345678"
              className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2.5 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
              disabled={isLoading}
              {...phoneForm.register("phone_number")}
            />
            {phoneForm.formState.errors.phone_number && (
              <p className="mt-1 text-sm text-red-600">
                {phoneForm.formState.errors.phone_number.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full min-h-[48px] items-center justify-center rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? spinner : t("login.continue")}
          </button>
        </form>
      </div>
    </div>
  );
}
