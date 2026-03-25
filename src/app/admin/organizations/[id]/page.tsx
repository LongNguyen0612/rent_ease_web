"use client";

import { useState, useEffect, useCallback, useRef, Fragment } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeftIcon,
  PlusIcon,
  XMarkIcon,
  BuildingOffice2Icon,
  HomeModernIcon,
  UsersIcon,
  PhoneIcon,
  BanknotesIcon,
  BoltIcon,
  QrCodeIcon,
  PhotoIcon,
  ArrowUpTrayIcon,
} from "@heroicons/react/24/outline";
import QRCode from "qrcode";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { OrganizationDetail, UserSummary } from "@/types";

// --- Schema ---

const createLandlordSchema = z.object({
  phone_number: z
    .string()
    .min(1, "Phone number is required")
    .regex(/^[0-9]{9,11}$/, "Must be 9-11 digits"),
  name: z.string().min(1, "Name is required"),
});

type CreateLandlordFormData = z.infer<typeof createLandlordSchema>;

// --- Loading Skeleton ---

function DetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-8 w-48 rounded bg-gray-200" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
          <div className="h-6 w-32 rounded bg-gray-200" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-4 w-full rounded bg-gray-200" />
            ))}
          </div>
        </div>
        <div className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
          <div className="h-6 w-32 rounded bg-gray-200" />
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-4 w-full rounded bg-gray-200" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Info Row ---

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
      <div>
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="text-sm text-gray-900">{value || "—"}</p>
      </div>
    </div>
  );
}

// --- Landlord Card ---

function LandlordCard({ landlord }: { landlord: UserSummary }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
        {(landlord.name || "L")[0].toUpperCase()}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-gray-900">
          {landlord.name || "—"}
        </p>
        <p className="text-xs text-gray-500">{landlord.phone_number}</p>
      </div>
    </div>
  );
}

// --- Create Landlord Modal ---

function CreateLandlordModal({
  isOpen,
  onClose,
  onSuccess,
  orgId,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  orgId: string;
}) {
  const { t, te } = useLocaleStore();
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreateLandlordFormData>({
    resolver: zodResolver(createLandlordSchema),
    defaultValues: { phone_number: "", name: "" },
  });

  const handleSubmit = async (data: CreateLandlordFormData) => {
    setApiError(null);
    setIsSubmitting(true);
    try {
      await api.post(`/api/admin/organizations/${orgId}/landlords`, data);
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        te(error.response?.data?.detail) || t("admin.failedCreateLandlord"),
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
              {t("admin.createLandlord")}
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
            {/* Phone */}
            <div className="mb-4">
              <label
                htmlFor="landlord_phone"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("admin.landlordPhone")}
              </label>
              <input
                id="landlord_phone"
                type="text"
                placeholder={t("admin.landlordPhonePlaceholder")}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={isSubmitting}
                {...form.register("phone_number")}
              />
              {form.formState.errors.phone_number && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.phone_number.message}
                </p>
              )}
            </div>

            {/* Name */}
            <div className="mb-6">
              <label
                htmlFor="landlord_name"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("admin.landlordName")}
              </label>
              <input
                id="landlord_name"
                type="text"
                placeholder={t("admin.landlordNamePlaceholder")}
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
                  t("admin.createLandlord")
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Fragment>
  );
}

// --- QR Code Modal ---

function QrCodeModal({
  isOpen,
  onClose,
  orgSlug,
  orgName,
}: {
  isOpen: boolean;
  onClose: () => void;
  orgSlug: string;
  orgName: string;
}) {
  const { t } = useLocaleStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const url = `https://roompilot.site/${orgSlug}/login`;

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, url, {
        width: 200,
        margin: 2,
      });
    }
  }, [isOpen, url]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `${orgSlug}-qr.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  if (!isOpen) return null;

  return (
    <Fragment>
      <div
        className="fixed inset-0 z-50 bg-black/50"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              {t("admin.qrCode")}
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

          <div className="flex flex-col items-center">
            <div className="mb-4 rounded-lg border border-gray-200 p-4">
              <canvas ref={canvasRef} />
            </div>
            <p className="mb-1 text-sm font-medium text-gray-900">{orgName}</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary-600 hover:underline"
            >
              {url}
            </a>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="flex-1 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700"
            >
              {t("admin.downloadQr")}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              {t("common.close")}
            </button>
          </div>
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

export default function OrganizationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useLocaleStore();
  const orgId = params.id as string;

  const [org, setOrg] = useState<OrganizationDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLandlordModalOpen, setIsLandlordModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const fetchOrg = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get<OrganizationDetail>(
        `/api/admin/organizations/${orgId}`,
      );
      setOrg(res.data);
    } catch {
      setError(t("admin.failedLoadOrg"));
    } finally {
      setIsLoading(false);
    }
  }, [orgId, t]);

  useEffect(() => {
    fetchOrg();
  }, [fetchOrg]);

  const handleLandlordCreated = () => {
    setIsLandlordModalOpen(false);
    setToast(t("admin.landlordCreated"));
    fetchOrg();
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setToast(t("admin.failedUploadLogo"));
      return;
    }

    // Validate file size (2MB)
    if (file.size > 2 * 1024 * 1024) {
      setToast(t("admin.failedUploadLogo"));
      return;
    }

    setIsUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      await api.post(`/api/admin/organizations/${orgId}/logo`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setToast(t("admin.logoUploaded"));
      fetchOrg();
    } catch {
      setToast(t("admin.failedUploadLogo"));
    } finally {
      setIsUploadingLogo(false);
      // Reset the input so the same file can be re-selected
      e.target.value = "";
    }
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("vi-VN").format(value);

  if (isLoading) {
    return (
      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/organizations")}
          className="mb-4 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {t("admin.backToOrganizations")}
        </button>
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !org) {
    return (
      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/organizations")}
          className="mb-4 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {t("admin.backToOrganizations")}
        </button>
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-gray-500">{error || t("admin.failedLoadOrg")}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Back + Title */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => router.push("/admin/organizations")}
          className="mb-2 inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {t("admin.backToOrganizations")}
        </button>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-50">
              <BuildingOffice2Icon className="h-6 w-6 text-primary-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{org.name}</h2>
              <p className="text-sm text-gray-500">{org.slug}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsQrModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            <QrCodeIcon className="h-5 w-5" />
            {t("admin.generateQr")}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <HomeModernIcon className="h-4 w-4" />
            {t("admin.roomsLabel")}
          </div>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {org.room_count}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <UsersIcon className="h-4 w-4" />
            {t("admin.tenantsLabel")}
          </div>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {org.tenant_count}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <BoltIcon className="h-4 w-4" />
            {t("admin.electricLabel")}
          </div>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {formatCurrency(org.electric_price_per_unit)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
            </svg>
            {t("admin.waterLabel")}
          </div>
          <p className="mt-1 text-2xl font-bold text-gray-900">
            {formatCurrency(org.water_price_per_unit)}
          </p>
        </div>
      </div>

      {/* Logo Section */}
      <div className="mb-6 rounded-xl bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-gray-900">
          {t("admin.orgLogo")}
        </h3>
        <div className="flex items-center gap-6">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
            {org.logo_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={org.logo_url}
                alt={`${org.name} logo`}
                className="h-full w-full object-contain"
              />
            ) : (
              <PhotoIcon className="h-10 w-10 text-gray-300" />
            )}
          </div>
          <div>
            {!org.logo_url && (
              <p className="mb-2 text-sm text-gray-500">{t("admin.noLogo")}</p>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60">
              <ArrowUpTrayIcon className="h-4 w-4" />
              {isUploadingLogo ? t("admin.uploading") : t("admin.uploadLogo")}
              <input
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={handleLogoUpload}
                disabled={isUploadingLogo}
              />
            </label>
            <p className="mt-1 text-xs text-gray-400">
              {t("admin.logoRequirements")}
            </p>
          </div>
        </div>
      </div>

      {/* Detail Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Organization Info */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-gray-900">
            {t("admin.orgInfo")}
          </h3>
          <div className="divide-y divide-gray-100">
            <InfoRow
              icon={BuildingOffice2Icon}
              label={t("admin.orgName")}
              value={org.name}
            />
            <InfoRow
              icon={PhoneIcon}
              label={t("admin.phoneLabel")}
              value={org.phone}
            />
            <InfoRow
              icon={BuildingOffice2Icon}
              label={t("admin.address")}
              value={org.address}
            />
            <InfoRow
              icon={BanknotesIcon}
              label={t("admin.bankAccount")}
              value={
                org.bank_account_number
                  ? `${org.bank_account_number} (${org.bank_name})`
                  : null
              }
            />
          </div>
        </div>

        {/* Landlords */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              {t("admin.landlords")}
            </h3>
            <button
              type="button"
              onClick={() => setIsLandlordModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-primary-700"
            >
              <PlusIcon className="h-4 w-4" />
              {t("admin.createLandlord")}
            </button>
          </div>

          {org.landlords.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <UsersIcon className="h-10 w-10 text-gray-300" />
              <p className="mt-2 text-sm text-gray-500">
                {t("admin.noLandlords")}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {org.landlords.map((landlord) => (
                <LandlordCard key={landlord.id} landlord={landlord} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <CreateLandlordModal
        isOpen={isLandlordModalOpen}
        onClose={() => setIsLandlordModalOpen(false)}
        onSuccess={handleLandlordCreated}
        orgId={orgId}
      />

      <QrCodeModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        orgSlug={org.slug}
        orgName={org.name}
      />

      {/* Toast */}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
