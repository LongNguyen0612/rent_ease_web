"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  BuildingOffice2Icon,
  UsersIcon,
  BookOpenIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useAuthStore } from "@/stores/auth-store";
import { useSidebarStore } from "@/stores/sidebar-store";
import { useLocaleStore } from "@/stores/locale-store";
import LanguageToggle from "@/components/LanguageToggle";

interface NavItem {
  key: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

const navItems: NavItem[] = [
  { key: "admin.organizations", href: "/admin/organizations", icon: BuildingOffice2Icon },
  { key: "admin.users", href: "/admin/users", icon: UsersIcon },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { clearAuth, hydrate: hydrateAuth } = useAuthStore();
  const { t } = useLocaleStore();
  const {
    isCollapsed,
    isMobileOpen,
    toggleCollapsed,
    openMobile,
    closeMobile,
    hydrate: hydrateSidebar,
  } = useSidebarStore();

  const [hydrated, setHydrated] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

  // Skip layout for /admin/login
  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) return;
    hydrateAuth();
    hydrateSidebar();
    setHydrated(true);
  }, [hydrateAuth, hydrateSidebar, isLoginPage]);

  useEffect(() => {
    if (isLoginPage || !hydrated) return;
    const token = localStorage.getItem("token");
    const storedRole = localStorage.getItem("role");
    if (!token) {
      router.replace("/admin/login");
    } else if (storedRole !== "global") {
      router.replace("/admin/login");
    }
  }, [hydrated, router, isLoginPage]);

  useEffect(() => {
    closeMobile();
  }, [pathname, closeMobile]);

  const handleLogout = useCallback(() => {
    clearAuth();
    router.replace("/admin/login");
  }, [clearAuth, router]);

  // Render login page without sidebar
  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const storedRole = typeof window !== "undefined" ? localStorage.getItem("role") : null;
  if (!token || storedRole !== "global") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  const pageTitle = (() => {
    const match = navItems.find(
      (item) => pathname === item.href || pathname.startsWith(item.href + "/"),
    );
    if (match) return t(match.key);
    return t("admin.title");
  })();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={closeMobile}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex flex-col bg-white shadow-lg transition-all duration-300
          md:relative md:z-auto
          ${isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          ${isCollapsed ? "w-16" : "w-64"}
        `}
      >
        {/* Branding */}
        <div className="flex h-16 shrink-0 items-center border-b border-gray-200 px-4">
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded bg-primary-600 text-sm font-bold text-white">
                A
              </div>
              <span className="text-xl font-bold text-primary-600">{t("admin.title")}</span>
            </div>
          )}
          {isCollapsed && (
            <div className="mx-auto flex h-8 w-8 items-center justify-center rounded bg-primary-600 text-sm font-bold text-white">
              A
            </div>
          )}
          <button
            onClick={closeMobile}
            className="ml-auto rounded-md p-1 text-gray-500 hover:bg-gray-100 md:hidden"
            aria-label="Close sidebar"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2 py-4">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary-50 text-primary-700"
                        : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                    } ${isCollapsed ? "justify-center" : ""}`}
                    title={isCollapsed ? t(item.key) : undefined}
                  >
                    <Icon
                      className={`h-5 w-5 shrink-0 ${
                        isActive ? "text-primary-600" : "text-gray-400"
                      }`}
                    />
                    {!isCollapsed && <span className="ml-3">{t(item.key)}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Guide button */}
        <div className="border-t border-gray-200 p-2">
          <a
            href="/admin-guide.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center rounded-md px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-primary-50 hover:text-primary-600 ${
              isCollapsed ? "justify-center" : ""
            }`}
            title={isCollapsed ? t("admin.guide") : undefined}
          >
            <BookOpenIcon className="h-5 w-5 shrink-0 text-gray-400" />
            {!isCollapsed && <span className="ml-3">{t("admin.guide")}</span>}
          </a>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-16 shrink-0 items-center border-b border-gray-200 bg-white px-4 shadow-sm">
          <button
            onClick={openMobile}
            className="mr-3 rounded-md p-1.5 text-gray-500 hover:bg-gray-100 md:hidden"
            aria-label="Open sidebar"
          >
            <Bars3Icon className="h-6 w-6" />
          </button>

          <button
            onClick={toggleCollapsed}
            className="mr-3 hidden rounded-md p-1.5 text-gray-500 hover:bg-gray-100 md:block"
            aria-label="Toggle sidebar"
          >
            <Bars3Icon className="h-5 w-5" />
          </button>

          <h1 className="text-lg font-semibold text-gray-800">{pageTitle}</h1>

          <div className="ml-auto flex items-center gap-3">
            <LanguageToggle />
            <div className="relative">
              <button
                onClick={() => setAvatarOpen((v) => !v)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-gray-100"
              >
                <span className="hidden text-sm text-gray-600 sm:inline">
                  {t("admin.globalAdmin")}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
                  A
                </div>
              </button>
              {avatarOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setAvatarOpen(false)} />
                  <div className="absolute right-0 z-50 mt-1 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                    <div className="border-b border-gray-100 px-4 py-2">
                      <p className="text-sm font-medium text-gray-800">{t("admin.globalAdmin")}</p>
                      <p className="text-xs text-gray-500">admin</p>
                    </div>
                    <button
                      onClick={() => {
                        setAvatarOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 transition hover:bg-red-50"
                    >
                      <ArrowRightOnRectangleIcon className="h-4 w-4" />
                      {t("nav.logout")}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
