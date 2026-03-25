"use client";

import { useState, useEffect, useCallback, Fragment } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeftIcon,
  UserIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
  DocumentTextIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Room } from "@/types";

/* ------------------------------------------------------------------ */
/*  Toast                                                              */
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
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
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
        className="ml-2 rounded p-0.5 hover:bg-white/20"
      >
        <XMarkIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Add Tenant Modal                                                   */
/* ------------------------------------------------------------------ */

function AddTenantModal({
  isOpen,
  onClose,
  onSuccess,
  roomId,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  roomId: string;
}) {
  const { t, te } = useLocaleStore();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setPhone("");
      setName("");
      setApiError(null);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setApiError(t("tenantMgmt.phoneRequired"));
      return;
    }
    setApiError(null);
    setIsSubmitting(true);
    try {
      await api.post(`/api/rooms/${roomId}/assign`, {
        tenant_phone_number: phone.trim(),
        tenant_name: name.trim(),
      });
      onSuccess();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        te(error.response?.data?.detail) || t("tenantMgmt.failedAssign"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Fragment>
      <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              {t("tenantMgmt.addTenant")}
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

          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label
                htmlFor="tenant_phone"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("tenantMgmt.tenantPhoneNumber")}
              </label>
              <input
                id="tenant_phone"
                type="text"
                placeholder={t("tenantMgmt.phonePlaceholder")}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isSubmitting}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="mb-6">
              <label
                htmlFor="tenant_name"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("tenantMgmt.tenantName")}
              </label>
              <input
                id="tenant_name"
                type="text"
                placeholder={t("tenantMgmt.namePlaceholder")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
              >
                {t("tenantMgmt.cancel")}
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
                  t("tenantMgmt.addTenant")
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Fragment>
  );
}

/* ------------------------------------------------------------------ */
/*  Confirm Remove Modal                                               */
/* ------------------------------------------------------------------ */

function ConfirmRemoveModal({
  isOpen,
  tenantName,
  onClose,
  onConfirm,
  isSubmitting,
}: {
  isOpen: boolean;
  tenantName: string;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
}) {
  const { t } = useLocaleStore();

  if (!isOpen) return null;

  return (
    <Fragment>
      <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="mb-2 text-lg font-semibold text-gray-900">
            {t("tenantMgmt.removeTenant")}
          </h2>
          <p className="mb-6 text-sm text-gray-600">
            {t("tenantMgmt.removeConfirm", { name: tenantName })}
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
            >
              {t("tenantMgmt.cancel")}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isSubmitting}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {isSubmitting ? t("tenantMgmt.removing") : t("tenantMgmt.remove")}
            </button>
          </div>
        </div>
      </div>
    </Fragment>
  );
}

/* ------------------------------------------------------------------ */
/*  Skeleton                                                           */
/* ------------------------------------------------------------------ */

function DetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-6 w-48 rounded bg-gray-200" />
      <div className="rounded-xl bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="h-8 w-32 rounded bg-gray-200" />
        <div className="mt-4 flex gap-4">
          <div className="h-5 w-24 rounded bg-gray-200" />
          <div className="h-5 w-24 rounded bg-gray-200" />
          <div className="h-5 w-24 rounded bg-gray-200" />
        </div>
      </div>
      <div className="rounded-xl bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="h-6 w-40 rounded bg-gray-200" />
        <div className="mt-4 space-y-3">
          <div className="h-12 rounded bg-gray-200" />
          <div className="h-12 rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function RoomDetailPage() {
  const router = useRouter();
  const params = useParams();
  const roomId = params.id as string;
  const { t, te, n } = useLocaleStore();

  const [room, setRoom] = useState<Room | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);

  // Add tenant modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Remove tenant state
  const [removingTenant, setRemovingTenant] = useState<{
    phone: string;
    name: string;
  } | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const fetchRoom = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get<Room>(`/api/rooms/${roomId}`);
      setRoom(res.data);
    } catch {
      setError(t("rooms.failedLoad"));
    } finally {
      setIsLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  const handleAddTenantSuccess = () => {
    setIsAddModalOpen(false);
    setToast({ message: t("tenantMgmt.tenantAdded"), variant: "success" });
    fetchRoom();
  };

  const handleRemoveTenant = async () => {
    if (!removingTenant) return;
    setIsRemoving(true);
    try {
      await api.post(`/api/rooms/${roomId}/unassign`, {
        tenant_phone_number: removingTenant.phone,
      });
      setRemovingTenant(null);
      setToast({ message: t("tenantMgmt.tenantRemoved"), variant: "success" });
      fetchRoom();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setToast({
        message:
          te(error.response?.data?.detail) || t("tenantMgmt.failedRemove"),
        variant: "error",
      });
      setRemovingTenant(null);
    } finally {
      setIsRemoving(false);
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="mb-4">
          <nav className="text-sm text-gray-500">
            <Link href="/dashboard/rooms" className="hover:text-primary-600">
              {t("nav.rooms")}
            </Link>
            <span className="mx-2">/</span>
            <span className="text-gray-400">{t("rooms.loading")}</span>
          </nav>
        </div>
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !room) {
    return (
      <div>
        <div className="mb-4">
          <Link
            href="/dashboard/rooms"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            {t("rooms.backToRooms")}
          </Link>
        </div>
        <div className="rounded-xl bg-red-50 p-6 text-center">
          <p className="text-sm text-red-600">
            {error || t("rooms.roomNotFound")}
          </p>
        </div>
      </div>
    );
  }

  const isAvailable = room.status === "available";
  const badgeBg = isAvailable
    ? "bg-green-100 text-green-800"
    : "bg-orange-100 text-orange-800";
  const badgeLabel = isAvailable ? t("rooms.available") : t("rooms.occupied");

  return (
    <div>
      {/* Breadcrumb */}
      <div className="mb-4">
        <nav className="text-sm text-gray-500">
          <Link href="/dashboard/rooms" className="hover:text-primary-600">
            {t("nav.rooms")}
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-gray-900">
            {t("rooms.roomNumber", { number: room.room_number })}
          </span>
        </nav>
      </div>

      {/* Header Card */}
      <div className="mb-6 rounded-xl bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-gray-900">
                {t("rooms.roomNumber", { number: room.room_number })}
              </h2>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${badgeBg}`}
              >
                {badgeLabel}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-gray-600">
              <p>
                <span className="font-medium text-gray-700">{t("rooms.rent")}</span>{" "}
                {n(room.room_price)} {t("rooms.vndPerMonth")}
              </p>
              <p>
                <span className="font-medium text-gray-700">{t("rooms.electric")}</span>{" "}
                {n(room.electric_price_per_unit)} {t("rooms.vndPerKwh")}
              </p>
              <p>
                <span className="font-medium text-gray-700">{t("rooms.water")}</span>{" "}
                {n(room.water_price_per_unit)} {t("rooms.vndPerM3")}
              </p>
              {room.checkin_date && (
                <p>
                  <span className="font-medium text-gray-700">{t("rooms.checkin")}</span>{" "}
                  {new Date(room.checkin_date).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                router.push(`/dashboard/rooms/${roomId}/bills`)
              }
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <ClockIcon className="h-4 w-4" />
              {t("rooms.billingHistory")}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard/rooms")}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              {t("rooms.back")}
            </button>
          </div>
        </div>
      </div>

      {/* Tenants Section */}
      <div className="rounded-xl bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            {t("tenantMgmt.tenantsCount", { count: room.tenants.length })}
          </h3>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          >
            <PlusIcon className="h-4 w-4" />
            {t("tenantMgmt.addTenant")}
          </button>
        </div>

        {room.tenants.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 py-8 text-center">
            <UserIcon className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">
              {t("tenantMgmt.noTenants")}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {room.tenants.map((tenant) => (
              <div
                key={tenant.id}
                className="py-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100">
                      <UserIcon className="h-5 w-5 text-primary-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">
                        {tenant.name || t("tenantMgmt.unnamedTenant")}
                      </p>
                      <p className="text-xs text-gray-500">
                        {tenant.phone_number}
                      </p>
                    </div>
                  </div>

                  <div className="ml-2 flex shrink-0 items-center gap-2">
                    <Link
                      href={`/dashboard/rooms/${roomId}/tenant/${tenant.id}/documents`}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                      title={t("tenantMgmt.viewDocuments")}
                    >
                      <DocumentTextIcon className="h-4 w-4" />
                      <span className="hidden sm:inline">{t("tenantMgmt.viewDocuments")}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setRemovingTenant({
                          phone: tenant.phone_number,
                          name: tenant.name || tenant.phone_number,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                      title={t("tenantMgmt.remove")}
                    >
                      <TrashIcon className="h-4 w-4" />
                      <span className="hidden sm:inline">{t("tenantMgmt.remove")}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Tenant Modal */}
      <AddTenantModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={handleAddTenantSuccess}
        roomId={roomId}
      />

      {/* Confirm Remove Modal */}
      <ConfirmRemoveModal
        isOpen={removingTenant !== null}
        tenantName={removingTenant?.name || ""}
        onClose={() => setRemovingTenant(null)}
        onConfirm={handleRemoveTenant}
        isSubmitting={isRemoving}
      />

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
