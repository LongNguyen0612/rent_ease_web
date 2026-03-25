"use client";

import { useState, useEffect, useCallback, Fragment } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  PlusIcon,
  XMarkIcon,
  BuildingOffice2Icon,
  HomeModernIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { OrganizationSummary } from "@/types";

// --- Schema ---

const createOrgSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers, and hyphens only"),
  address: z.string().optional(),
});

type CreateOrgFormData = z.infer<typeof createOrgSchema>;

// --- Skeleton ---

function OrgCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border-l-4 border-l-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div className="h-6 w-32 rounded bg-gray-200" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-24 rounded bg-gray-200" />
        <div className="h-4 w-20 rounded bg-gray-200" />
      </div>
    </div>
  );
}

// --- Organization Card ---

function OrgCard({
  org,
  onClick,
}: {
  org: OrganizationSummary;
  onClick: () => void;
}) {
  const { t } = useLocaleStore();

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl border-l-4 border-l-primary-500 bg-white p-5 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500"
    >
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50">
          <BuildingOffice2Icon className="h-5 w-5 text-primary-600" />
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-gray-900">{org.name}</h3>
          <p className="text-xs text-gray-400">{org.slug}</p>
        </div>
      </div>
      {org.address && (
        <p className="mb-3 truncate text-sm text-gray-500">{org.address}</p>
      )}
      <div className="flex items-center gap-4 text-sm text-gray-600">
        <span className="inline-flex items-center gap-1">
          <HomeModernIcon className="h-4 w-4 text-gray-400" />
          {t("admin.rooms", { count: org.room_count })}
        </span>
        <span className="inline-flex items-center gap-1">
          <UsersIcon className="h-4 w-4 text-gray-400" />
          {t("admin.tenants", { count: org.tenant_count })}
        </span>
      </div>
    </button>
  );
}

// --- Empty State ---

function EmptyState() {
  const { t } = useLocaleStore();
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <BuildingOffice2Icon className="h-16 w-16 text-gray-300" />
      <h3 className="mt-4 text-lg font-semibold text-gray-700">
        {t("admin.noOrgsTitle")}
      </h3>
      <p className="mt-1 text-sm text-gray-500">
        {t("admin.noOrgsDesc")}
      </p>
    </div>
  );
}

// --- Create Organization Modal ---

function CreateOrgModal({
  isOpen,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t, te } = useLocaleStore();
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreateOrgFormData>({
    resolver: zodResolver(createOrgSchema),
    defaultValues: { name: "", slug: "", address: "" },
  });

  // Auto-generate slug from name
  const watchName = form.watch("name");
  useEffect(() => {
    if (watchName && !form.formState.dirtyFields.slug) {
      const slug = watchName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
      form.setValue("slug", slug);
    }
  }, [watchName, form]);

  const handleSubmit = async (data: CreateOrgFormData) => {
    setApiError(null);
    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        name: data.name,
        slug: data.slug,
      };
      if (data.address) {
        payload.address = data.address;
      }
      await api.post("/api/admin/organizations", payload);
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        te(error.response?.data?.detail) || t("admin.failedCreate"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      form.reset();
      setApiError(null);
    }
  }, [isOpen, form]);

  if (!isOpen) return null;

  return (
    <Fragment>
      <div
        className="fixed inset-0 z-50 bg-black/50"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              {t("admin.createOrganization")}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              aria-label="Close"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          {apiError && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-center text-sm text-red-600">
              {apiError}
            </p>
          )}

          <form onSubmit={form.handleSubmit(handleSubmit)}>
            {/* Name */}
            <div className="mb-4">
              <label
                htmlFor="org_name"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("admin.orgName")}
              </label>
              <input
                id="org_name"
                type="text"
                placeholder={t("admin.orgNamePlaceholder")}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={isSubmitting}
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            {/* Slug */}
            <div className="mb-4">
              <label
                htmlFor="org_slug"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("admin.slug")}
              </label>
              <input
                id="org_slug"
                type="text"
                placeholder={t("admin.slugPlaceholder")}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={isSubmitting}
                {...form.register("slug")}
              />
              {form.formState.errors.slug && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.slug.message}
                </p>
              )}
            </div>

            {/* Address */}
            <div className="mb-6">
              <label
                htmlFor="org_address"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("admin.address")}
              </label>
              <input
                id="org_address"
                type="text"
                placeholder={t("admin.addressPlaceholder")}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={isSubmitting}
                {...form.register("address")}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
              >
                {t("common.cancel")}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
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
                  t("admin.createOrganization")
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Fragment>
  );
}

// --- Toast ---

function Toast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-sm font-medium text-white shadow-lg">
      {message}
      <button
        type="button"
        onClick={onClose}
        className="ml-2 rounded p-0.5 hover:bg-green-700"
      >
        <XMarkIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

// --- Main Page ---

export default function OrganizationsPage() {
  const router = useRouter();
  const { t } = useLocaleStore();

  const [orgs, setOrgs] = useState<OrganizationSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fetchOrgs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get<OrganizationSummary[]>("/api/admin/organizations");
      setOrgs(res.data);
    } catch {
      // 401 handled by interceptor
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrgs();
  }, [fetchOrgs]);

  const handleCreateSuccess = () => {
    setIsModalOpen(false);
    setToast(t("admin.orgCreated"));
    fetchOrgs();
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-800">
          {t("admin.allOrganizations")}
        </h2>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
        >
          <PlusIcon className="h-5 w-5" />
          {t("admin.createOrganization")}
        </button>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <OrgCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && orgs.length === 0 && <EmptyState />}

      {/* Organization Grid */}
      {!isLoading && orgs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {orgs.map((org) => (
            <OrgCard
              key={org.id}
              org={org}
              onClick={() => router.push(`/admin/organizations/${org.id}`)}
            />
          ))}
        </div>
      )}

      {/* Create Organization Modal */}
      <CreateOrgModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />

      {/* Success Toast */}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
