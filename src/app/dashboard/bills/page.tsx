"use client";

import { useState, useEffect, useCallback, Fragment } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Bill } from "@/types";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type StatusFilter = "ALL" | "UNPAID" | "PENDING_PAYMENT" | "PAID";

interface GenerateSummary {
  generated: number;
  skipped: number;
  already_exists: number;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function currentMonth(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_VI = ["Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"];

function MonthPicker({
  value,
  onChange,
  locale,
}: {
  value: string;
  onChange: (v: string) => void;
  locale: string;
}) {
  const [year, monthStr] = value.split("-");
  const monthIdx = parseInt(monthStr, 10) - 1;
  const months = locale === "vi" ? MONTHS_VI : MONTHS_EN;
  const years = Array.from({ length: 5 }, (_, i) => parseInt(year, 10) - 2 + i);

  return (
    <div className="flex items-center gap-2">
      <select
        value={monthIdx}
        onChange={(e) => {
          const m = String(parseInt(e.target.value, 10) + 1).padStart(2, "0");
          onChange(`${year}-${m}`);
        }}
        className="rounded-lg border-0 bg-gray-50 px-3 py-2 text-sm text-gray-900 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
      >
        {months.map((label, idx) => (
          <option key={idx} value={idx}>{label}</option>
        ))}
      </select>
      <select
        value={year}
        onChange={(e) => {
          onChange(`${e.target.value}-${monthStr}`);
        }}
        className="rounded-lg border-0 bg-gray-50 px-3 py-2 text-sm text-gray-900 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
      >
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Status Badge                                                       */
/* ------------------------------------------------------------------ */

function StatusBadge({ status }: { status: Bill["status"] }) {
  const { t } = useLocaleStore();
  const map: Record<Bill["status"], string> = {
    UNPAID: "bg-red-100 text-red-800",
    PENDING_PAYMENT: "bg-amber-100 text-amber-800",
    PAID: "bg-green-100 text-green-800",
  };
  const labels: Record<Bill["status"], string> = {
    UNPAID: t("bills.unpaid"),
    PENDING_PAYMENT: t("bills.pending"),
    PAID: t("bills.paid"),
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${map[status]}`}
    >
      {labels[status]}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Table Skeleton                                                     */
/* ------------------------------------------------------------------ */

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-12 rounded bg-gray-200" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Bill Detail Panel (slide-out)                                      */
/* ------------------------------------------------------------------ */

function BillDetailPanel({
  bill,
  onClose,
}: {
  bill: Bill;
  onClose: () => void;
}) {
  const { t, n, locale } = useLocaleStore();
  return (
    <Fragment>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
      />
      {/* Panel */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {t("bills.billDetail")} &mdash; {bill.billing_month}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Summary */}
          <div className="rounded-lg bg-primary-50 p-4">
            <p className="text-sm font-medium text-primary-700">{t("bills.totalAmount")}</p>
            <p className="text-2xl font-bold text-primary-900">
              {n(bill.total_amount)} VND
            </p>
            <div className="mt-2">
              <StatusBadge status={bill.status} />
            </div>
          </div>

          {/* Room info */}
          <Section title={t("bills.roomInfo")}>
            <Row label={t("bills.room")} value={bill.room_number ?? "-"} />
            <Row label={t("bills.tenant")} value={bill.tenant_name ?? "-"} />
          </Section>

          {/* Room Rent */}
          <Section title={t("bills.roomRent")}>
            <Row label={t("bills.monthlyRent")} value={`${n(bill.room_price)} VND`} />
          </Section>

          {/* Electricity */}
          <Section title={t("bills.electricity")}>
            <Row label={t("bills.prevReading")} value={String(bill.electric_old)} />
            <Row label={t("bills.currReading")} value={String(bill.electric_new)} />
            <Row label={t("bills.used")} value={`${bill.electric_used} kWh`} />
            <Row
              label={t("bills.unitPrice")}
              value={`${n(bill.electric_unit_price)} VND/kWh`}
            />
            <Row
              label={t("bills.subtotal")}
              value={`${n(bill.electric_total)} VND`}
              bold
            />
          </Section>

          {/* Water */}
          <Section title={t("bills.waterSection")}>
            <Row label={t("bills.prevReading")} value={String(bill.water_old)} />
            <Row label={t("bills.currReading")} value={String(bill.water_new)} />
            <Row label={t("bills.used")} value={`${bill.water_used} m\u00B3`} />
            <Row
              label={t("bills.unitPrice")}
              value={`${n(bill.water_unit_price)} VND/m\u00B3`}
            />
            <Row
              label={t("bills.subtotal")}
              value={`${n(bill.water_total)} VND`}
              bold
            />
          </Section>

          {/* Payment info */}
          {bill.payment_confirmed_at && (
            <Section title={t("bills.payment")}>
              <Row
                label={t("bills.confirmedAt")}
                value={new Date(bill.payment_confirmed_at).toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}
              />
            </Section>
          )}
        </div>
      </div>
    </Fragment>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold text-gray-700">{title}</h4>
      <div className="divide-y divide-gray-100 rounded-md bg-white shadow-sm">
        {children}
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-2 text-sm">
      <span className="text-gray-600">{label}</span>
      <span
        className={bold ? "font-semibold text-gray-900" : "text-gray-900"}
      >
        {value}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Confirmation Dialog                                                */
/* ------------------------------------------------------------------ */

function ConfirmDialog({
  title,
  message,
  confirmLabel,
  confirmColor,
  isLoading,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  confirmColor?: string;
  isLoading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useLocaleStore();
  const btnColor =
    confirmColor ?? "bg-primary-600 hover:bg-primary-700 focus:ring-primary-500";

  return (
    <Fragment>
      <div className="fixed inset-0 z-50 bg-black/50" onClick={onCancel} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="mt-2 text-sm text-gray-600">{message}</p>
          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={isLoading}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
            >
              {t("bills.cancel")}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isLoading}
              className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-white transition focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${btnColor}`}
            >
              {isLoading ? (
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
                confirmLabel
              )}
            </button>
          </div>
        </div>
      </div>
    </Fragment>
  );
}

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
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

const FILTER_TAB_KEYS: { key: string; value: StatusFilter }[] = [
  { key: "bills.all", value: "ALL" },
  { key: "bills.unpaid", value: "UNPAID" },
  { key: "bills.pendingPayment", value: "PENDING_PAYMENT" },
  { key: "bills.paid", value: "PAID" },
];

export default function BillsPage() {
  const { t, te, n, locale } = useLocaleStore();
  // State
  const [billingMonth, setBillingMonth] = useState(currentMonth);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [bills, setBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Detail panel
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  // Generate
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateSummary, setGenerateSummary] =
    useState<GenerateSummary | null>(null);

  // Confirm payment
  const [confirmBillId, setConfirmBillId] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  // Toast
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);

  // --- Fetch bills ---
  const fetchBills = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {
        billing_month: billingMonth,
      };
      if (filter !== "ALL") {
        params.status = filter;
      }
      const res = await api.get<Bill[]>("/api/bills", { params });
      setBills(res.data);
    } catch {
      // Interceptor handles 401
    } finally {
      setIsLoading(false);
    }
  }, [billingMonth, filter]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  // --- Generate bills ---
  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await api.post<GenerateSummary>("/api/bills/generate", {
        billing_month: billingMonth,
      });
      setGenerateSummary(res.data);
      setShowGenerateDialog(false);
      setToast({ message: t("bills.billsGenerated"), variant: "success" });
      fetchBills();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setShowGenerateDialog(false);
      setToast({
        message:
          te(error.response?.data?.detail) || t("bills.failedGenerate"),
        variant: "error",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // --- Confirm payment ---
  const handleConfirmPayment = async () => {
    if (!confirmBillId) return;
    setIsConfirming(true);
    try {
      await api.post(`/api/bills/${confirmBillId}/confirm-payment`);
      setConfirmBillId(null);
      setToast({
        message: t("bills.paymentConfirmed"),
        variant: "success",
      });
      fetchBills();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setConfirmBillId(null);
      setToast({
        message:
          te(error.response?.data?.detail) || t("bills.failedConfirm"),
        variant: "error",
      });
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div>
      {/* Top bar: Month picker + Generate */}
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-gray-700">
            {t("bills.billingMonth")}
          </span>
          <MonthPicker value={billingMonth} onChange={setBillingMonth} locale={locale} />
        </div>
        <button
          type="button"
          onClick={() => setShowGenerateDialog(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
        >
          {t("bills.generateBills")}
        </button>
      </div>

      {/* Generate summary banner */}
      {generateSummary && (
        <div className="mb-4 flex items-center justify-between rounded-md bg-blue-50 px-4 py-3">
          <p className="text-sm text-blue-800">
            <span className="font-semibold">{t("bills.generated")}</span>{" "}
            {generateSummary.generated} &bull;{" "}
            <span className="font-semibold">{t("bills.skipped")}</span>{" "}
            {generateSummary.skipped} &bull;{" "}
            <span className="font-semibold">{t("bills.alreadyExists")}</span>{" "}
            {generateSummary.already_exists}
          </p>
          <button
            type="button"
            onClick={() => setGenerateSummary(null)}
            className="ml-4 text-blue-500 hover:text-blue-700"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Filter tabs */}
      <div className="mb-6 flex gap-1 rounded-xl bg-gray-50 shadow-sm p-1">
        {FILTER_TAB_KEYS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilter(tab.value)}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
              filter === tab.value
                ? "bg-white text-primary-700 shadow-sm"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            {t(tab.key)}
          </button>
        ))}
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <TableSkeleton />
        </div>
      )}

      {/* Empty state */}
      {!isLoading && bills.length === 0 && (
        <div className="rounded-xl bg-white py-12 text-center shadow-sm">
          <p className="text-sm text-gray-500">
            {t("bills.noBillsFound", { month: billingMonth })}
          </p>
        </div>
      )}

      {/* Bills table */}
      {!isLoading && bills.length > 0 && (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.roomNumber")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.tenantName")}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.totalAmount")}
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.status")}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {bills.map((bill) => (
                  <tr
                    key={bill.id}
                    onClick={() => setSelectedBill(bill)}
                    className="cursor-pointer transition hover:bg-gray-50"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                      {bill.room_number ?? "-"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                      {bill.tenant_name || "-"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-bold text-gray-900">
                      {n(bill.total_amount)} VND
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-center">
                      <StatusBadge status={bill.status} />
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      {bill.status === "PENDING_PAYMENT" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmBillId(bill.id);
                          }}
                          className="inline-flex items-center rounded-md bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                        >
                          {t("bills.confirmPayment")}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bill Detail Panel */}
      {selectedBill && (
        <BillDetailPanel
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
        />
      )}

      {/* Generate Bills Confirmation Dialog */}
      {showGenerateDialog && (
        <ConfirmDialog
          title={t("bills.generateTitle")}
          message={t("bills.generateMsg", { month: billingMonth })}
          confirmLabel={t("bills.generate")}
          isLoading={isGenerating}
          onConfirm={handleGenerate}
          onCancel={() => setShowGenerateDialog(false)}
        />
      )}

      {/* Confirm Payment Dialog */}
      {confirmBillId && (
        <ConfirmDialog
          title={t("bills.confirmPaymentTitle")}
          message={t("bills.confirmPaymentMsg")}
          confirmLabel={t("bills.confirm")}
          confirmColor="bg-green-600 hover:bg-green-700 focus:ring-green-500"
          isLoading={isConfirming}
          onConfirm={handleConfirmPayment}
          onCancel={() => setConfirmBillId(null)}
        />
      )}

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
