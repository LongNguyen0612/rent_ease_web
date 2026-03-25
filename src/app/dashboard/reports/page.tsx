"use client";

import { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import {
  DocumentArrowDownIcon,
  TableCellsIcon,
  CurrencyDollarIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function currentMonth(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function currentYear(): number {
  return new Date().getFullYear();
}

const MONTHS_EN = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_VI = [
  "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
  "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
];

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
          <option key={idx} value={idx}>
            {label}
          </option>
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
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}

function YearPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const years = Array.from({ length: 5 }, (_, i) => value - 2 + i);

  return (
    <select
      value={value}
      onChange={(e) => onChange(parseInt(e.target.value, 10))}
      className="rounded-lg border-0 bg-gray-50 px-3 py-2 text-sm text-gray-900 ring-1 ring-inset ring-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:bg-white"
    >
      {years.map((y) => (
        <option key={y} value={y}>
          {y}
        </option>
      ))}
    </select>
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
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Report Card                                                        */
/* ------------------------------------------------------------------ */

function ReportCard({
  icon: Icon,
  iconColor,
  title,
  description,
  filterNode,
  isLoading,
  onDownload,
  downloadLabel,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  iconColor: string;
  title: string;
  description: string;
  filterNode?: React.ReactNode;
  isLoading: boolean;
  onDownload: () => void;
  downloadLabel: string;
}) {
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconColor}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        {filterNode && <div>{filterNode}</div>}
        {!filterNode && <div />}
        <button
          type="button"
          onClick={onDownload}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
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
            <DocumentArrowDownIcon className="h-5 w-5" />
          )}
          {downloadLabel}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Column header maps (bilingual)                                     */
/* ------------------------------------------------------------------ */

function getMonthlyBillsHeaders(locale: string) {
  return locale === "vi"
    ? ["STT", "Phòng", "Người thuê", "Tháng", "Tiền phòng", "Điện cũ", "Điện mới", "Điện tiêu thụ", "Tiền điện", "Nước cũ", "Nước mới", "Nước tiêu thụ", "Tiền nước", "Tổng cộng", "Trạng thái"]
    : ["#", "Room", "Tenant", "Month", "Room Price", "Elec Old", "Elec New", "Elec Used", "Elec Cost", "Water Old", "Water New", "Water Used", "Water Cost", "Total", "Status"];
}

function getPaymentStatusHeaders(locale: string) {
  return locale === "vi"
    ? ["STT", "Phòng", "Người thuê", "Tổng tiền", "Trạng thái", "Ngày thanh toán"]
    : ["#", "Room", "Tenant", "Total", "Status", "Payment Date"];
}

function getRevenueSummaryHeaders(locale: string) {
  return locale === "vi"
    ? ["Tháng", "Tiền phòng", "Tiền điện", "Tiền nước", "Tổng doanh thu", "Đã thu", "Chưa thu"]
    : ["Month", "Room Revenue", "Electric Revenue", "Water Revenue", "Total Revenue", "Collected", "Uncollected"];
}

function getTenantListHeaders(locale: string) {
  return locale === "vi"
    ? ["STT", "Họ tên", "Số điện thoại", "Phòng", "Ngày nhận phòng"]
    : ["#", "Full Name", "Phone Number", "Room", "Check-in Date"];
}

/* ------------------------------------------------------------------ */
/*  Excel download helpers                                             */
/* ------------------------------------------------------------------ */

function fmtNum(v: unknown, locale: string): string {
  if (v == null) return "";
  const num = Number(v);
  if (isNaN(num)) return String(v);
  return num.toLocaleString(locale === "vi" ? "vi-VN" : "en-US");
}

function fmtStatus(status: string, locale: string): string {
  if (locale === "vi") {
    const map: Record<string, string> = {
      UNPAID: "Chưa thanh toán",
      PENDING_PAYMENT: "Chờ xác nhận",
      PAID: "Đã thanh toán",
    };
    return map[status] || status;
  }
  const map: Record<string, string> = {
    UNPAID: "Unpaid",
    PENDING_PAYMENT: "Pending",
    PAID: "Paid",
  };
  return map[status] || status;
}

function downloadExcel(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>[],
  headers: string[],
  filename: string,
  sheetName: string,
) {
  // Build AOA (array of arrays) manually — headers + data rows
  const aoa: unknown[][] = [headers];
  for (const row of data) {
    // Sort keys numerically (col0, col1, col2, ..., col14)
    const keys = Object.keys(row).sort((a, b) => {
      const na = parseInt(a.replace("col", ""), 10);
      const nb = parseInt(b.replace("col", ""), 10);
      return na - nb;
    });
    aoa.push(keys.map((k) => row[k]));
  }
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = headers.map((h) => ({ wch: Math.max(h.length + 4, 16) }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename);
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function ReportsPage() {
  const { t, locale } = useLocaleStore();

  // Filters
  const [billsMonth, setBillsMonth] = useState(currentMonth);
  const [paymentMonth, setPaymentMonth] = useState(currentMonth);
  const [revenueYear, setRevenueYear] = useState(currentYear);

  // Loading states
  const [loadingBills, setLoadingBills] = useState(false);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [loadingRevenue, setLoadingRevenue] = useState(false);
  const [loadingTenants, setLoadingTenants] = useState(false);

  // Toast
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);

  /* ---- Monthly Bills Report ---- */
  const handleMonthlyBills = async () => {
    setLoadingBills(true);
    try {
      const res = await api.get("/api/reports/monthly-bills", {
        params: { billing_month: billsMonth },
      });
      const raw = res.data as Array<Record<string, unknown>>;
      if (!raw.length) {
        setToast({ message: t("reports.noData"), variant: "error" });
        return;
      }
      const headers = getMonthlyBillsHeaders(locale);
      const rows = raw.map((r, i) => ({
        col0: i + 1,
        col1: r.room_number ?? "",
        col2: r.tenant_names ?? "",
        col3: r.billing_month ?? "",
        col4: fmtNum(r.room_price, locale),
        col5: r.electric_old ?? 0,
        col6: r.electric_new ?? 0,
        col7: r.electric_used ?? 0,
        col8: fmtNum(r.electric_total, locale),
        col9: r.water_old ?? 0,
        col10: r.water_new ?? 0,
        col11: r.water_used ?? 0,
        col12: fmtNum(r.water_total, locale),
        col13: fmtNum(r.total_amount, locale),
        col14: fmtStatus(String(r.status ?? ""), locale),
      }));
      const fn = locale === "vi" ? `hoa-don-thang-${billsMonth}.xlsx` : `monthly-bills-${billsMonth}.xlsx`;
      downloadExcel(rows, headers, fn, t("reports.monthlyBills"));
      setToast({ message: t("reports.downloadSuccess"), variant: "success" });
    } catch {
      setToast({ message: t("reports.downloadFailed"), variant: "error" });
    } finally {
      setLoadingBills(false);
    }
  };

  /* ---- Payment Status Report ---- */
  const handlePaymentStatus = async () => {
    setLoadingPayment(true);
    try {
      const res = await api.get("/api/reports/payment-status", {
        params: { billing_month: paymentMonth },
      });
      const raw = res.data as Array<Record<string, unknown>>;
      if (!raw.length) {
        setToast({ message: t("reports.noData"), variant: "error" });
        return;
      }
      const headers = getPaymentStatusHeaders(locale);
      const rows = raw.map((r, i) => ({
        col0: i + 1,
        col1: r.room_number ?? "",
        col2: r.tenant_names ?? "",
        col3: fmtNum(r.total_amount, locale),
        col4: fmtStatus(String(r.status ?? ""), locale),
        col5: r.payment_confirmed_at ? new Date(String(r.payment_confirmed_at)).toLocaleDateString(locale === "vi" ? "vi-VN" : "en-US") : "",
      }));
      const fn = locale === "vi" ? `thanh-toan-${paymentMonth}.xlsx` : `payment-status-${paymentMonth}.xlsx`;
      downloadExcel(rows, headers, fn, t("reports.paymentStatus"));
      setToast({ message: t("reports.downloadSuccess"), variant: "success" });
    } catch {
      setToast({ message: t("reports.downloadFailed"), variant: "error" });
    } finally {
      setLoadingPayment(false);
    }
  };

  /* ---- Revenue Summary Report ---- */
  const handleRevenueSummary = async () => {
    setLoadingRevenue(true);
    try {
      const res = await api.get("/api/reports/revenue-summary", {
        params: { year: revenueYear },
      });
      const raw = res.data as Array<Record<string, unknown>>;
      if (!raw.length) {
        setToast({ message: t("reports.noData"), variant: "error" });
        return;
      }
      const headers = getRevenueSummaryHeaders(locale);
      const rows = raw.map((r) => ({
        col0: r.billing_month ?? "",
        col1: fmtNum(r.total_room_price, locale),
        col2: fmtNum(r.total_electric, locale),
        col3: fmtNum(r.total_water, locale),
        col4: fmtNum(r.total_revenue, locale),
        col5: fmtNum(r.total_paid, locale),
        col6: fmtNum(r.total_unpaid, locale),
      }));
      const fn = locale === "vi" ? `doanh-thu-${revenueYear}.xlsx` : `revenue-summary-${revenueYear}.xlsx`;
      downloadExcel(rows, headers, fn, t("reports.revenueSummary"));
      setToast({ message: t("reports.downloadSuccess"), variant: "success" });
    } catch {
      setToast({ message: t("reports.downloadFailed"), variant: "error" });
    } finally {
      setLoadingRevenue(false);
    }
  };

  /* ---- Tenant List Report ---- */
  const handleTenantList = async () => {
    setLoadingTenants(true);
    try {
      const res = await api.get("/api/reports/tenant-list");
      const raw = res.data as Array<Record<string, unknown>>;
      if (!raw.length) {
        setToast({ message: t("reports.noData"), variant: "error" });
        return;
      }
      const headers = getTenantListHeaders(locale);
      const rows = raw.map((r, i) => ({
        col0: i + 1,
        col1: r.name ?? "",
        col2: r.phone_number ?? "",
        col3: r.room_number ?? "",
        col4: r.checkin_date ? new Date(String(r.checkin_date)).toLocaleDateString(locale === "vi" ? "vi-VN" : "en-US") : "",
      }));
      const fn = locale === "vi" ? "danh-sach-nguoi-thue.xlsx" : "tenant-list.xlsx";
      downloadExcel(rows, headers, fn, t("reports.tenantList"));
      setToast({ message: t("reports.downloadSuccess"), variant: "success" });
    } catch {
      setToast({ message: t("reports.downloadFailed"), variant: "error" });
    } finally {
      setLoadingTenants(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">{t("reports.title")}</h2>
        <p className="mt-1 text-sm text-gray-500">{t("reports.subtitle")}</p>
      </div>

      {/* Report cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Monthly Bills */}
        <ReportCard
          icon={TableCellsIcon}
          iconColor="bg-blue-100 text-blue-600"
          title={t("reports.monthlyBills")}
          description={t("reports.monthlyBillsDesc")}
          isLoading={loadingBills}
          onDownload={handleMonthlyBills}
          downloadLabel={t("reports.download")}
          filterNode={
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">
                {t("reports.filterMonth")}
              </label>
              <MonthPicker value={billsMonth} onChange={setBillsMonth} locale={locale} />
            </div>
          }
        />

        {/* 2. Payment Status */}
        <ReportCard
          icon={DocumentArrowDownIcon}
          iconColor="bg-amber-100 text-amber-600"
          title={t("reports.paymentStatus")}
          description={t("reports.paymentStatusDesc")}
          isLoading={loadingPayment}
          onDownload={handlePaymentStatus}
          downloadLabel={t("reports.download")}
          filterNode={
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">
                {t("reports.filterMonth")}
              </label>
              <MonthPicker value={paymentMonth} onChange={setPaymentMonth} locale={locale} />
            </div>
          }
        />

        {/* 3. Revenue Summary */}
        <ReportCard
          icon={CurrencyDollarIcon}
          iconColor="bg-green-100 text-green-600"
          title={t("reports.revenueSummary")}
          description={t("reports.revenueSummaryDesc")}
          isLoading={loadingRevenue}
          onDownload={handleRevenueSummary}
          downloadLabel={t("reports.download")}
          filterNode={
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-gray-500">
                {t("reports.filterYear")}
              </label>
              <YearPicker value={revenueYear} onChange={setRevenueYear} />
            </div>
          }
        />

        {/* 4. Tenant List */}
        <ReportCard
          icon={UsersIcon}
          iconColor="bg-purple-100 text-purple-600"
          title={t("reports.tenantList")}
          description={t("reports.tenantListDesc")}
          isLoading={loadingTenants}
          onDownload={handleTenantList}
          downloadLabel={t("reports.download")}
        />
      </div>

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
