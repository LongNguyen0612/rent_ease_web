"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { XMarkIcon, ReceiptPercentIcon } from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Bill } from "@/types";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function fmt(n: number | string): string {
  return Number(n).toLocaleString();
}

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
/*  Bill Detail Panel                                                  */
/* ------------------------------------------------------------------ */

function BillDetailPanel({
  bill,
  onClose,
}: {
  bill: Bill;
  onClose: () => void;
}) {
  const { t } = useLocaleStore();
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-800">{t("tenantBills.billDetail")}</h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">{t("bills.billingMonth")}</p>
              <p className="text-lg font-bold text-gray-900">
                {bill.billing_month}
              </p>
            </div>
            <StatusBadge status={bill.status} />
          </div>

          {bill.room_number && (
            <p className="mb-4 text-sm text-gray-500">
              {t("bills.room") + ":"} <span className="font-medium">{bill.room_number}</span>
            </p>
          )}

          {/* Breakdown */}
          <div className="space-y-4">
            {/* Room Rent */}
            <div className="rounded-md border border-gray-200 p-4">
              <h3 className="mb-2 text-sm font-semibold text-gray-700">
                {t("tenantBills.roomRent")}
              </h3>
              <p className="text-lg font-bold text-gray-900">
                {fmt(bill.room_price)} VND
              </p>
            </div>

            {/* Electricity */}
            <div className="rounded-md border border-gray-200 p-4">
              <h3 className="mb-2 text-sm font-semibold text-gray-700">
                {t("tenantBills.electricity")}
              </h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-500">{t("tenantBills.oldReading")}</span>{" "}
                  <span className="font-medium">{fmt(bill.electric_old)}</span>
                </div>
                <div>
                  <span className="text-gray-500">{t("tenantBills.newReading")}</span>{" "}
                  <span className="font-medium">{fmt(bill.electric_new)}</span>
                </div>
                <div>
                  <span className="text-gray-500">{t("tenantBills.used")}</span>{" "}
                  <span className="font-medium">
                    {fmt(bill.electric_used)} kWh
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("tenantBills.unitPrice")}</span>{" "}
                  <span className="font-medium">
                    {fmt(bill.electric_unit_price)} VND
                  </span>
                </div>
              </div>
              <p className="mt-2 text-right text-sm font-bold text-gray-900">
                {t("tenantBills.subtotal")} {fmt(bill.electric_total)} VND
              </p>
            </div>

            {/* Water */}
            <div className="rounded-md border border-gray-200 p-4">
              <h3 className="mb-2 text-sm font-semibold text-gray-700">
                {t("tenantBills.water")}
              </h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-500">{t("tenantBills.oldReading")}</span>{" "}
                  <span className="font-medium">{fmt(bill.water_old)}</span>
                </div>
                <div>
                  <span className="text-gray-500">{t("tenantBills.newReading")}</span>{" "}
                  <span className="font-medium">{fmt(bill.water_new)}</span>
                </div>
                <div>
                  <span className="text-gray-500">{t("tenantBills.used")}</span>{" "}
                  <span className="font-medium">
                    {fmt(bill.water_used)} m3
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">{t("tenantBills.unitPrice")}</span>{" "}
                  <span className="font-medium">
                    {fmt(bill.water_unit_price)} VND
                  </span>
                </div>
              </div>
              <p className="mt-2 text-right text-sm font-bold text-gray-900">
                {t("tenantBills.subtotal")} {fmt(bill.water_total)} VND
              </p>
            </div>

            {/* Total */}
            <div className="rounded-md border-2 border-primary-200 bg-primary-50 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-primary-700">
                  {t("bills.totalAmount")}
                </h3>
                <p className="text-xl font-bold text-primary-700">
                  {fmt(bill.total_amount)} VND
                </p>
              </div>
            </div>
          </div>

          {/* Pay Now button for UNPAID */}
          {bill.status === "UNPAID" && (
            <Link
              href={`/tenant/pay/${bill.id}`}
              className="mt-6 flex w-full items-center justify-center rounded-md bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
            >
              {t("bills.payNow")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function TenantBillsPage() {
  const { t } = useLocaleStore();
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<Bill[]>("/api/tenants/me/bills");
        setBills(res.data);
      } catch {
        setError(t("bills.failedLoadBills"));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-lg bg-gray-200" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-800">{t("bills.allBills")}</h2>
        </div>

        {bills.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-gray-500">
            <ReceiptPercentIcon className="mx-auto mb-3 h-10 w-10 text-gray-300" />
            {t("bills.noBillsFoundGeneric")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-6 py-3 font-medium text-gray-500">
                    {t("bills.month")}
                  </th>
                  <th className="px-6 py-3 font-medium text-gray-500">{t("bills.room")}</th>
                  <th className="px-6 py-3 text-right font-medium text-gray-500">
                    {t("bills.totalAmount")}
                  </th>
                  <th className="px-6 py-3 font-medium text-gray-500">
                    {t("bills.status")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {bills.map((bill) => (
                  <tr
                    key={bill.id}
                    onClick={() => setSelectedBill(bill)}
                    className="cursor-pointer transition-colors hover:bg-gray-50"
                  >
                    <td className="px-6 py-3 font-medium text-gray-900">
                      {bill.billing_month}
                    </td>
                    <td className="px-6 py-3 text-gray-600">
                      {bill.room_number ?? "-"}
                    </td>
                    <td className="px-6 py-3 text-right font-semibold text-gray-900">
                      {fmt(bill.total_amount)} VND
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={bill.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bill Detail Slide-out Panel */}
      {selectedBill && (
        <BillDetailPanel
          bill={selectedBill}
          onClose={() => setSelectedBill(null)}
        />
      )}
    </>
  );
}
