"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  HomeIcon,
  ReceiptPercentIcon,
  DocumentTextIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  ChevronDownIcon,
  BookOpenIcon,
  BuildingOffice2Icon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/stores/auth-store";
import { useLocaleStore } from "@/stores/locale-store";
import LanguageToggle from "@/components/LanguageToggle";
import api from "@/lib/api";

interface NavTab {
  key: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

const navTabKeys: NavTab[] = [
  { key: "nav.home", href: "/tenant", icon: HomeIcon },
  { key: "nav.bills", href: "/tenant/bills", icon: ReceiptPercentIcon },
  { key: "nav.documents", href: "/tenant/documents", icon: DocumentTextIcon },
];

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { clearAuth, hydrate } = useAuthStore();
  const { t } = useLocaleStore();
  const [hydrated, setHydrated] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [orgName, setOrgName] = useState<string>("");
  const [orgLogoUrl, setOrgLogoUrl] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    hydrate();
    setHydrated(true);
  }, [hydrate]);

  // Protected route check
  useEffect(() => {
    if (!hydrated) return;
    const token = localStorage.getItem("token");
    const storedRole = localStorage.getItem("role");
    if (!token || storedRole !== "tenant") {
      router.replace("/login");
    }
  }, [hydrated, router]);

  // Fetch org info for branding
  useEffect(() => {
    if (!hydrated) return;
    const token = localStorage.getItem("token");
    if (!token) return;
    api
      .get<{ name: string; logo_url: string | null }>("/api/tenants/org-info")
      .then((res) => {
        setOrgName(res.data.name ?? "");
        setOrgLogoUrl(res.data.logo_url ?? null);
      })
      .catch(() => {});
  }, [hydrated]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close dropdown on route change
  useEffect(() => {
    setDropdownOpen(false);
  }, [pathname]);

  const handleLogout = useCallback(() => {
    clearAuth();
    router.replace("/login");
  }, [clearAuth, router]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const storedRole =
    typeof window !== "undefined" ? localStorage.getItem("role") : null;
  if (!token || storedRole !== "tenant") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      {/* Top Nav Bar */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-2">
            {orgLogoUrl ? (
              <img src={orgLogoUrl} alt={orgName} width={32} height={32} className="rounded object-cover" />
            ) : (
              <BuildingOffice2Icon className="h-8 w-8 text-primary-500" />
            )}
            {orgName && <span className="text-xl font-bold text-primary-600">{orgName}</span>}
          </div>

          {/* Tabs */}
          <nav className="hidden sm:flex sm:items-center sm:gap-1">
            {navTabKeys.map((tab) => {
              const isActive =
                tab.href === "/tenant"
                  ? pathname === "/tenant"
                  : pathname.startsWith(tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary-50 text-primary-700"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t(tab.key)}
                </Link>
              );
            })}
          </nav>

          {/* Language + Profile */}
          <div className="flex items-center gap-2">
          <LanguageToggle />
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
            >
              <UserCircleIcon className="h-6 w-6 text-gray-400" />
              <ChevronDownIcon className="h-4 w-4 text-gray-400" />
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 mt-1 w-44 rounded-md border border-gray-200 bg-white py-1 shadow-lg">
                <Link
                  href="/tenant/profile"
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <UserCircleIcon className="h-4 w-4 text-gray-400" />
                  {t("nav.profile")}
                </Link>
                <a
                  href="/user-guide.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <BookOpenIcon className="h-4 w-4 text-gray-400" />
                  {t("nav.guide")}
                </a>
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-red-50 hover:text-red-600"
                >
                  <ArrowRightOnRectangleIcon className="h-4 w-4 text-gray-400" />
                  {t("nav.logout")}
                </button>
              </div>
            )}
          </div>
          </div>
        </div>

        {/* Mobile tab bar */}
        <nav className="flex border-t border-gray-100 sm:hidden">
          {navTabKeys.map((tab) => {
            const isActive =
              tab.href === "/tenant"
                ? pathname === "/tenant"
                : pathname.startsWith(tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "text-primary-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Icon className="h-5 w-5" />
                {t(tab.key)}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Page content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
