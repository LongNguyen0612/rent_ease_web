"use client";

import { useState, useEffect, useCallback } from "react";
import {
  UserCircleIcon,
  ShieldCheckIcon,
  HomeModernIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";

interface AppUser {
  id: string;
  phone_number: string;
  name: string;
  role: string;
  org_id: string | null;
  org_name?: string;
  room_id: string | null;
  deleted_at: string | null;
  created_at: string;
}

type RoleFilter = "all" | "global" | "landlord" | "tenant";

const ROLE_ICONS: Record<string, typeof ShieldCheckIcon> = {
  global: ShieldCheckIcon,
  landlord: HomeModernIcon,
  tenant: UserIcon,
};

const ROLE_COLORS: Record<string, string> = {
  global: "bg-purple-100 text-purple-700",
  landlord: "bg-blue-100 text-blue-700",
  tenant: "bg-green-100 text-green-700",
};

export default function AdminUsersPage() {
  const { t, locale } = useLocaleStore();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<RoleFilter>("all");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filter !== "all") params.role = filter;
      const res = await api.get("/api/admin/users", { params });
      setUsers(res.data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const roleLabel = (role: string): string => {
    if (locale === "vi") {
      const map: Record<string, string> = { global: "Quản trị viên", landlord: "Chủ trọ", tenant: "Người thuê" };
      return map[role] || role;
    }
    const map: Record<string, string> = { global: "Global Admin", landlord: "Landlord", tenant: "Tenant" };
    return map[role] || role;
  };

  const filters: { key: RoleFilter; label: string }[] = [
    { key: "all", label: locale === "vi" ? "Tất cả" : "All" },
    { key: "global", label: locale === "vi" ? "Quản trị" : "Global" },
    { key: "landlord", label: locale === "vi" ? "Chủ trọ" : "Landlord" },
    { key: "tenant", label: locale === "vi" ? "Người thuê" : "Tenant" },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          {t("admin.users")}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {locale === "vi" ? "Quản lý tất cả người dùng trong hệ thống" : "Manage all users in the system"}
        </p>
      </div>

      {/* Filter tabs */}
      <div className="mb-4 flex gap-1 rounded-xl bg-gray-100 p-1">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
              filter === f.key
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* User count */}
      <p className="mb-4 text-sm text-gray-500">
        {users.length} {locale === "vi" ? "người dùng" : "users"}
      </p>

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-200" />
          ))}
        </div>
      )}

      {/* User list */}
      {!loading && users.length === 0 && (
        <div className="rounded-xl bg-white py-12 text-center shadow-sm">
          <UserCircleIcon className="mx-auto h-12 w-12 text-gray-300" />
          <p className="mt-3 text-sm text-gray-500">
            {locale === "vi" ? "Không tìm thấy người dùng" : "No users found"}
          </p>
        </div>
      )}

      {!loading && users.length > 0 && (
        <div className="space-y-2">
          {users.map((user) => {
            const Icon = ROLE_ICONS[user.role] || UserIcon;
            const colorClass = ROLE_COLORS[user.role] || "bg-gray-100 text-gray-700";
            return (
              <div
                key={user.id}
                className="flex items-center gap-4 rounded-xl bg-white px-4 py-3 shadow-sm"
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${colorClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {user.name || user.phone_number}
                  </p>
                  <p className="text-xs text-gray-500">{user.phone_number}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colorClass}`}>
                    {roleLabel(user.role)}
                  </span>
                  {user.org_name && (
                    <span className="text-xs text-gray-400">{user.org_name}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
