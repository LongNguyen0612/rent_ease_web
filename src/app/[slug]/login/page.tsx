"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/solid";
import { BuildingOffice2Icon } from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useLocaleStore } from "@/stores/locale-store";
import LanguageToggle from "@/components/LanguageToggle";

// --- Schemas ---

const phoneSchema = z.object({
  phone_number: z
    .string()
    .min(1, "Phone number is required")
    .regex(
      /^(0\d{9}|\+84\d{9}|admin)$/,
      "Enter a valid Vietnamese phone number (0xxxxxxxxx or +84xxxxxxxxx)",
    ),
});

const loginSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type PhoneFormData = z.infer<typeof phoneSchema>;
type LoginFormData = z.infer<typeof loginSchema>;

interface OrgInfo {
  name: string;
  slug: string;
  logo_url: string | null;
}

// --- Component ---

export default function SlugLoginPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const prefilledPhone = searchParams.get("phone") || "";
  const { isAuthenticated, role, setAuth, hydrate } = useAuthStore();
  const { t, te } = useLocaleStore();

  const [orgInfo, setOrgInfo] = useState<OrgInfo | null>(null);
  const [orgError, setOrgError] = useState(false);
  const [orgLoading, setOrgLoading] = useState(true);

  const [phase, setPhase] = useState<"phone" | "login" | "register">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch org info on mount
  useEffect(() => {
    let cancelled = false;
    async function fetchOrg() {
      try {
        const res = await api.get(`/api/org/${slug}/info`);
        if (!cancelled) {
          setOrgInfo(res.data);
          setOrgLoading(false);
        }
      } catch {
        if (!cancelled) {
          setOrgError(true);
          setOrgLoading(false);
        }
      }
    }
    fetchOrg();
    return () => { cancelled = true; };
  }, [slug]);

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

  // Phone form
  const phoneForm = useForm<PhoneFormData>({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone_number: prefilledPhone },
  });

  // Auto-check pre-filled phone from /login redirect
  useEffect(() => {
    if (!prefilledPhone || !orgInfo || phase !== "phone") return;
    const autoCheck = async () => {
      setIsLoading(true);
      try {
        const res = await api.post("/api/auth/check-phone", {
          phone_number: prefilledPhone,
        });
        const { registered, exists } = res.data;
        if (exists) {
          setPhoneNumber(prefilledPhone);
          setPhase(registered ? "login" : "register");
        }
      } catch {
        // ignore — user can manually submit
      } finally {
        setIsLoading(false);
      }
    };
    autoCheck();
  }, [prefilledPhone, orgInfo]);

  // Login form (password)
  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { password: "" },
  });

  // Register form (password) — reuses loginSchema
  const registerForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { password: "" },
  });

  const handleCheckPhone = async (data: PhoneFormData) => {
    setApiError(null);
    setIsLoading(true);
    try {
      const res = await api.post("/api/auth/check-phone", {
        phone_number: data.phone_number,
        org_slug: slug,
      });
      setPhoneNumber(data.phone_number);
      const { registered, exists } = res.data;
      if (registered) {
        setPhase("login");
      } else if (exists) {
        setPhase("register");
      } else {
        setApiError(t("login.phoneNotFound"));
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

  const handleLogin = async (data: LoginFormData) => {
    setApiError(null);
    setIsLoading(true);
    try {
      const res = await api.post("/api/auth/login", {
        phone_number: phoneNumber,
        password: data.password,
        org_slug: slug,
      });
      const { access_token, role: userRole, org_id } = res.data;
      setAuth(access_token, userRole, org_id);
      redirectByRole(userRole);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        te(error.response?.data?.detail) || t("login.loginFailed"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (data: LoginFormData) => {
    setApiError(null);
    setIsLoading(true);
    try {
      const res = await api.post("/api/auth/register", {
        phone_number: phoneNumber,
        password: data.password,
        org_slug: slug,
      });
      const { access_token, role: userRole, org_id } = res.data;
      setAuth(access_token, userRole, org_id);
      redirectByRole(userRole);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        te(error.response?.data?.detail) || t("login.registerFailed"),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToPhone = () => {
    setPhase("phone");
    setApiError(null);
    setShowPassword(false);
    loginForm.reset();
    registerForm.reset();
  };

  // Spinner element reused across buttons
  const spinner = (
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

  const buttonClasses =
    "flex w-full min-h-[48px] items-center justify-center rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

  // Title and description per phase
  const phaseTitle = () => {
    switch (phase) {
      case "phone":
        return t("login.welcome");
      case "login":
        return t("login.loginTitle");
      case "register":
        return t("login.registerTitle");
    }
  };

  const phaseDesc = () => {
    switch (phase) {
      case "phone":
        return t("login.enterPhone");
      case "login":
        return t("login.loginDesc");
      case "register":
        return t("login.registerDesc");
    }
  };

  // Password input with eye toggle
  const passwordInput = (
    formRegister: ReturnType<typeof loginForm.register>,
    error?: string,
  ) => (
    <div className="mb-4">
      <label
        htmlFor="password"
        className="mb-1 block text-sm font-medium text-gray-700"
      >
        {t("login.password")}
      </label>
      <div className="relative">
        <input
          id="password"
          type={showPassword ? "text" : "password"}
          placeholder={t("login.passwordPlaceholder")}
          className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 pr-10 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
          disabled={isLoading}
          {...formRegister}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
          tabIndex={-1}
        >
          {showPassword ? (
            <EyeSlashIcon className="h-5 w-5" />
          ) : (
            <EyeIcon className="h-5 w-5" />
          )}
        </button>
      </div>
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );

  // Loading state
  if (orgLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <svg
          className="h-8 w-8 animate-spin text-primary-600"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  // 404 state
  if (orgError || !orgInfo) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg text-center">
          <h1 className="text-6xl font-bold text-gray-300 mb-4">404</h1>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Organization Not Found</h2>
          <p className="text-gray-500 mb-6">
            The organization &ldquo;{slug}&rdquo; does not exist.
          </p>
          <button
            onClick={() => router.push("/login")}
            className="text-sm text-primary-600 hover:text-primary-700 hover:underline"
          >
            Go to login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="absolute right-4 top-4"><LanguageToggle /></div>
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg">
        {/* Org Logo & Name */}
        <div className="mb-6 flex flex-col items-center">
          {orgInfo.logo_url ? (
            <img
              src={orgInfo.logo_url}
              alt={orgInfo.name}
              width={80}
              height={80}
              className="rounded-lg object-contain"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-primary-100">
              <BuildingOffice2Icon className="h-10 w-10 text-primary-600" />
            </div>
          )}
          <h1 className="mt-3 text-2xl font-bold text-primary-600">
            {orgInfo.name}
          </h1>
        </div>

        {/* Title & subtitle */}
        <h2 className="mb-1 text-center text-lg font-semibold text-gray-800">
          {phaseTitle()}
        </h2>
        <p className="mb-6 text-center text-sm text-gray-500">
          {phaseDesc()}
        </p>

        {/* Phone display for non-phone phases */}
        {phase !== "phone" && (
          <div className="mb-4 rounded-md bg-gray-100 px-3 py-2 text-center text-sm font-medium text-gray-700">
            {phoneNumber}
          </div>
        )}

        {/* Error message */}
        {apiError && (
          <p className="mb-4 rounded-md bg-red-50 p-3 text-center text-sm text-red-600">
            {apiError}
          </p>
        )}

        {/* Phase: Phone Input */}
        {phase === "phone" && (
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
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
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
              className={buttonClasses}
            >
              {isLoading ? spinner : t("login.continue")}
            </button>
          </form>
        )}

        {/* Phase: Login (password) */}
        {phase === "login" && (
          <form onSubmit={loginForm.handleSubmit(handleLogin)}>
            {passwordInput(
              loginForm.register("password"),
              loginForm.formState.errors.password?.message,
            )}
            <button
              type="submit"
              disabled={isLoading}
              className={buttonClasses}
            >
              {isLoading ? spinner : t("login.loginButton")}
            </button>
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={handleBackToPhone}
                disabled={isLoading}
                className="text-sm text-primary-600 hover:text-primary-700 hover:underline disabled:opacity-60"
              >
                &larr; {t("login.backToPhone")}
              </button>
            </div>
          </form>
        )}

        {/* Phase: Register (set password) */}
        {phase === "register" && (
          <form onSubmit={registerForm.handleSubmit(handleRegister)}>
            {passwordInput(
              registerForm.register("password"),
              registerForm.formState.errors.password?.message,
            )}
            <button
              type="submit"
              disabled={isLoading}
              className={buttonClasses}
            >
              {isLoading ? spinner : t("login.registerButton")}
            </button>
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setApiError(null);
                  setShowPassword(false);
                  registerForm.reset();
                  setPhase("login");
                }}
                disabled={isLoading}
                className="text-sm text-primary-600 hover:text-primary-700 hover:underline disabled:opacity-60"
              >
                {t("login.haveAccount")}
              </button>
            </div>
            <div className="mt-2 text-center">
              <button
                type="button"
                onClick={handleBackToPhone}
                disabled={isLoading}
                className="text-sm text-primary-600 hover:text-primary-700 hover:underline disabled:opacity-60"
              >
                &larr; {t("login.backToPhone")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
