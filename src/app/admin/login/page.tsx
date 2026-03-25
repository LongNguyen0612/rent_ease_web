"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, EyeSlashIcon, ShieldCheckIcon } from "@heroicons/react/24/solid";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useLocaleStore } from "@/stores/locale-store";
import LanguageToggle from "@/components/LanguageToggle";

const passwordSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

type PasswordFormData = z.infer<typeof passwordSchema>;

export default function AdminLoginPageWrapper() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" /></div>}>
      <AdminLoginPage />
    </Suspense>
  );
}

function AdminLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledPhone = searchParams.get("phone") || "";
  const { isAuthenticated, role, setAuth, hydrate } = useAuthStore();
  const { t, te } = useLocaleStore();

  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // If no phone pre-filled, show phone input too
  const [phoneNumber, setPhoneNumber] = useState(prefilledPhone);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (isAuthenticated && role === "global") {
      router.replace("/admin/organizations");
    }
  }, [isAuthenticated, role, router]);

  const form = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "" },
  });

  const handleLogin = async (data: PasswordFormData) => {
    const phone = phoneNumber.trim();
    if (!phone) {
      setApiError(t("login.phoneRequired"));
      return;
    }
    setApiError(null);
    setIsLoading(true);
    try {
      const res = await api.post("/api/auth/login", {
        phone_number: phone,
        password: data.password,
      });
      const { access_token, role: userRole } = res.data;
      if (userRole !== "global") {
        setApiError(t("admin.notGlobalAdmin"));
        return;
      }
      setAuth(access_token, userRole);
      router.replace("/admin/organizations");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        te(error.response?.data?.detail) || t("login.loginFailed"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="absolute right-4 top-4"><LanguageToggle /></div>
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
        {/* Icon */}
        <div className="mb-6 flex flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary-100">
            <ShieldCheckIcon className="h-8 w-8 text-primary-600" />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900">
            {t("admin.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("admin.loginDesc")}
          </p>
        </div>

        {/* Phone badge (pre-filled from /login redirect) */}
        {prefilledPhone && (
          <div className="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-center text-sm font-medium text-gray-700">
            {prefilledPhone}
          </div>
        )}

        {/* Error */}
        {apiError && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-center text-sm text-red-600">
            {apiError}
          </p>
        )}

        <form onSubmit={form.handleSubmit(handleLogin)}>
          {/* Phone input — only show if no pre-filled phone */}
          {!prefilledPhone && (
            <div className="mb-4">
              <label htmlFor="phone_number" className="mb-1 block text-sm font-medium text-gray-700">
                {t("login.phoneLabel")}
              </label>
              <input
                id="phone_number"
                type="text"
                placeholder="0356415551"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
                disabled={isLoading}
              />
            </div>
          )}

          <div className="mb-6">
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">
              {t("login.password")}
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 pr-10 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
                disabled={isLoading}
                autoFocus={!!prefilledPhone}
                {...form.register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full min-h-[48px] items-center justify-center rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <svg className="h-5 w-5 animate-spin text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              t("login.loginButton")
            )}
          </button>

          {/* Back to phone */}
          {prefilledPhone && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => router.push("/login")}
                className="text-sm text-primary-600 hover:underline"
              >
                &larr; {t("login.backToPhone")}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
