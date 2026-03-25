"use client";

import { useState, useEffect, useCallback, Fragment } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { XMarkIcon, ArrowLeftIcon } from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Bill, Room } from "@/types";

/* ------------------------------------------------------------------ */
/*  Status badge                                                       */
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

          {/* Room Rent */}
          <Section title={t("bills.roomRent")}>
            <Row label={t("bills.monthlyRent")} value={n(bill.room_price)} />
          </Section>

          {/* Electricity */}
          <Section title={t("bills.electricity")}>
            <Row label={t("bills.prevReading")} value={String(bill.electric_old)} />
            <Row label={t("bills.currReading")} value={String(bill.electric_new)} />
            <Row label={t("bills.used")} value={`${bill.electric_used} kWh`} />
            <Row label={t("bills.unitPrice")} value={`${n(bill.electric_unit_price)} VND/kWh`} />
            <Row label={t("bills.subtotal")} value={`${n(bill.electric_total)} VND`} bold />
          </Section>

          {/* Water */}
          <Section title={t("bills.waterSection")}>
            <Row label={t("bills.prevReading")} value={String(bill.water_old)} />
            <Row label={t("bills.currReading")} value={String(bill.water_new)} />
            <Row label={t("bills.used")} value={`${bill.water_used} m\u00B3`} />
            <Row label={t("bills.unitPrice")} value={`${n(bill.water_unit_price)} VND/m\u00B3`} />
            <Row label={t("bills.subtotal")} value={`${n(bill.water_total)} VND`} bold />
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
      <span className={bold ? "font-semibold text-gray-900" : "text-gray-900"}>
        {value}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Table skeleton                                                     */
/* ------------------------------------------------------------------ */

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-10 rounded bg-gray-200" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function RoomBillsPage() {
  const params = useParams();
  const roomId = params.id as string;
  const { t, n } = useLocaleStore();

  const [room, setRoom] = useState<Room | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [roomRes, billsRes] = await Promise.all([
        api.get<Room>(`/api/rooms/${roomId}`),
        api.get<Bill[]>(`/api/rooms/${roomId}/bills`),
      ]);
      setRoom(roomRes.data);
      setBills(billsRes.data);
    } catch {
      // handled silently; interceptor handles 401
    } finally {
      setIsLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const roomNumber = room?.room_number ?? "...";

  return (
    <div>
      {/* Breadcrumb */}
      <div className="mb-4">
        <nav className="text-sm text-gray-500">
          <Link href="/dashboard/rooms" className="hover:text-primary-600">
            {t("nav.rooms")}
          </Link>
          <span className="mx-2">/</span>
          <Link
            href={`/dashboard/rooms/${roomId}`}
            className="hover:text-primary-600"
          >
            {t("rooms.roomNumber", { number: roomNumber })}
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-gray-900">{t("rooms.billingHistory")}</span>
        </nav>
      </div>

      {/* Title */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-800">
          {t("roomBills.billingHistoryTitle", { room: roomNumber })}
        </h2>
        <Link
          href={`/dashboard/rooms/${roomId}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {t("roomBills.backToRoom")}
        </Link>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <TableSkeleton />
        </div>
      ) : bills.length === 0 ? (
        <div className="rounded-xl bg-white py-12 text-center shadow-sm">
          <p className="text-sm text-gray-500">{t("roomBills.noBills")}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.billingMonth")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.tenant")}
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.totalAmount")}
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("bills.status")}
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
                      {bill.billing_month}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                      {bill.tenant_name || "-"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-semibold text-gray-900">
                      {n(bill.total_amount)} VND
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-center">
                      <StatusBadge status={bill.status} />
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
    </div>
  );
}
