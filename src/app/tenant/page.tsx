"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  HomeIcon,
  ExclamationTriangleIcon,
  BoltIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Bill, Room } from "@/types";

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
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function TenantHomePage() {
  const { t } = useLocaleStore();
  const [room, setRoom] = useState<Room | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [roomRes, billsRes] = await Promise.all([
          api.get<Room>("/api/tenants/me/room").catch(() => null),
          api.get<Bill[]>("/api/tenants/me/bills").catch(() => null),
        ]);
        if (roomRes) setRoom(roomRes.data);
        if (billsRes) setBills(billsRes.data);
      } catch {
        setError(t("tenantHome.failedLoad"));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const unpaidBills = bills.filter((b) => b.status === "UNPAID");
  const recentBills = bills.slice(0, 5);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-lg bg-gray-200" />
        <div className="h-24 animate-pulse rounded-lg bg-gray-200" />
        <div className="h-48 animate-pulse rounded-lg bg-gray-200" />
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
    <div className="space-y-6">
      {/* Room Info Card */}
      {room ? (
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <HomeIcon className="h-5 w-5 text-primary-500" />
            <h2 className="text-lg font-semibold text-gray-800">
              {t("rooms.roomNumber", { number: room.room_number })}
            </h2>
            <span
              className={`ml-auto inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                room.status === "occupied"
                  ? "bg-orange-100 text-orange-800"
                  : "bg-green-100 text-green-800"
              }`}
            >
              {room.status === "occupied" ? t("rooms.occupied") : t("rooms.available")}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-md bg-gray-50 p-3">
              <p className="text-xs font-medium text-gray-500">{t("tenantHome.monthlyRent")}</p>
              <p className="text-lg font-bold text-gray-900">
                {fmt(room.room_price)} VND
              </p>
            </div>
            <div className="rounded-md bg-gray-50 p-3">
              <p className="text-xs font-medium text-gray-500">
                {t("tenantHome.electricPrice")}
              </p>
              <p className="text-lg font-bold text-gray-900">
                {fmt(room.electric_price_per_unit)} VND/kWh
              </p>
            </div>
            <div className="rounded-md bg-gray-50 p-3">
              <p className="text-xs font-medium text-gray-500">{t("tenantHome.waterPrice")}</p>
              <p className="text-lg font-bold text-gray-900">
                {fmt(room.water_price_per_unit)} VND/m3
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-gray-500 shadow-sm">
          <HomeIcon className="mx-auto mb-2 h-10 w-10 text-gray-300" />
          <p>{t("tenantHome.notAssigned")}</p>
        </div>
      )}

      {/* Unpaid Bill Banner */}
      {unpaidBills.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="h-6 w-6 shrink-0 text-red-500" />
            <div className="flex-1">
              <h3 className="font-semibold text-red-800">
                {unpaidBills.length === 1 ? t("tenantHome.unpaidBills", { count: unpaidBills.length }) : t("tenantHome.unpaidBillsPlural", { count: unpaidBills.length })}
              </h3>
              <p className="mt-1 text-sm text-red-700">
                {t("tenantHome.total")}{" "}
                <span className="font-bold">
                  {fmt(
                    unpaidBills.reduce(
                      (sum, b) => sum + Number(b.total_amount),
                      0,
                    ),
                  )}{" "}
                  VND
                </span>
              </p>
              <Link
                href="/tenant/bills"
                className="mt-2 inline-block text-sm font-medium text-red-700 underline hover:text-red-900"
              >
                {t("tenantHome.viewBills")}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Recent Bills */}
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="font-semibold text-gray-800">{t("tenantHome.recentBills")}</h2>
          <Link
            href="/tenant/bills"
            className="text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            {t("tenantHome.viewAll")}
          </Link>
        </div>
        {recentBills.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-gray-500">
            <BoltIcon className="mx-auto mb-2 h-8 w-8 text-gray-300" />
            {t("tenantHome.noBillsYet")}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentBills.map((bill) => (
              <Link
                key={bill.id}
                href="/tenant/bills"
                className="flex items-center justify-between px-6 py-3 transition-colors hover:bg-gray-50"
              >
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {bill.billing_month}
                  </p>
                  <p className="text-xs text-gray-500">
                    {t("rooms.roomNumber", { number: bill.room_number ?? "-" })}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-900">
                    {fmt(bill.total_amount)} VND
                  </span>
                  <StatusBadge status={bill.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
