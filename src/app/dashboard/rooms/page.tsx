"use client";

import { useState, useEffect, useCallback, Fragment } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  PlusIcon,
  XMarkIcon,
  HomeModernIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Room } from "@/types";

// --- Schema ---

const addRoomSchema = z.object({
  room_number: z.string().min(1, "Room number is required"),
  room_price: z
    .number({ error: "Price must be a number" })
    .positive("Price must be greater than 0"),
  checkin_date: z.string().optional(),
});

type AddRoomFormData = z.infer<typeof addRoomSchema>;

// --- Skeleton ---

function RoomCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border-l-4 border-l-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div className="h-6 w-24 rounded bg-gray-200" />
        <div className="h-5 w-20 rounded-full bg-gray-200" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-32 rounded bg-gray-200" />
        <div className="h-4 w-28 rounded bg-gray-200" />
        <div className="h-4 w-36 rounded bg-gray-200" />
      </div>
    </div>
  );
}

// --- Room Card ---

function RoomCard({ room, onClick }: { room: Room; onClick: () => void }) {
  const { t, n } = useLocaleStore();
  const isAvailable = room.status === "available";
  const borderColor = isAvailable
    ? "border-l-status-available"
    : "border-l-status-occupied";
  const badgeBg = isAvailable ? "bg-green-100 text-green-800" : "bg-orange-100 text-orange-800";
  const badgeLabel = isAvailable ? t("rooms.available") : t("rooms.occupied");

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border-l-4 ${borderColor} bg-white p-5 text-left shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500`}
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900">
          {t("rooms.roomNumber", { number: room.room_number })}
        </h3>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeBg}`}
        >
          {badgeLabel}
        </span>
      </div>
      <div className="space-y-1 text-sm text-gray-600">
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
        {room.tenants.length > 0 && (
          <p className="mt-2">
            <span className="font-medium text-gray-700">{t("rooms.tenants")}</span>{" "}
            {room.tenants.map((tenant) => tenant.name || tenant.phone_number).join(", ")}
          </p>
        )}
      </div>
    </button>
  );
}

// --- Empty State ---

function EmptyState() {
  const { t } = useLocaleStore();
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <HomeModernIcon className="h-16 w-16 text-gray-300" />
      <h3 className="mt-4 text-lg font-semibold text-gray-700">
        {t("rooms.noRoomsTitle")}
      </h3>
      <p className="mt-1 text-sm text-gray-500">
        {t("rooms.noRoomsDesc")}
      </p>
    </div>
  );
}

// --- Add Room Modal ---

function AddRoomModal({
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

  const form = useForm<AddRoomFormData>({
    resolver: zodResolver(addRoomSchema),
    defaultValues: { room_number: "", room_price: 0, checkin_date: "" },
  });

  const handleSubmit = async (data: AddRoomFormData) => {
    setApiError(null);
    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        room_number: data.room_number,
        room_price: data.room_price,
      };
      if (data.checkin_date) {
        payload.checkin_date = data.checkin_date;
      }
      await api.post("/api/rooms", payload);
      form.reset();
      onSuccess();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setApiError(
        te(error.response?.data?.detail) || t("rooms.failedCreate"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      form.reset();
      setApiError(null);
    }
  }, [isOpen, form]);

  if (!isOpen) return null;

  return (
    <Fragment>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50"
        onClick={onClose}
      />
      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">{t("rooms.addRoom")}</h2>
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
            {/* Room Number */}
            <div className="mb-4">
              <label
                htmlFor="room_number"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("rooms.roomNumberLabel")}
              </label>
              <input
                id="room_number"
                type="text"
                placeholder={t("rooms.roomNumberPlaceholder")}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={isSubmitting}
                {...form.register("room_number")}
              />
              {form.formState.errors.room_number && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.room_number.message}
                </p>
              )}
            </div>

            {/* Monthly Price */}
            <div className="mb-4">
              <label
                htmlFor="room_price"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("rooms.monthlyPrice")}
              </label>
              <input
                id="room_price"
                type="number"
                placeholder={t("rooms.monthlyPricePlaceholder")}
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 placeholder-gray-400 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={isSubmitting}
                {...form.register("room_price", { valueAsNumber: true })}
              />
              {form.formState.errors.room_price && (
                <p className="mt-1 text-sm text-red-600">
                  {form.formState.errors.room_price.message}
                </p>
              )}
            </div>

            {/* Check-in Date */}
            <div className="mb-6">
              <label
                htmlFor="checkin_date"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                {t("rooms.checkinDate")}{" "}
                <span className="text-gray-400">({t("rooms.optional")})</span>
              </label>
              <input
                id="checkin_date"
                type="date"
                className="w-full rounded-lg border-0 bg-gray-50 px-3 py-2 text-gray-900 ring-1 ring-inset ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                disabled={isSubmitting}
                {...form.register("checkin_date")}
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
                {t("rooms.cancel")}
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
                  t("rooms.addRoom")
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

export default function RoomsPage() {
  const router = useRouter();
  const { t } = useLocaleStore();

  const [rooms, setRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fetchRooms = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get<Room[]>("/api/rooms");
      setRooms(res.data);
    } catch {
      // Error handled by interceptor for 401; others silently fail
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const handleAddSuccess = () => {
    setIsModalOpen(false);
    setToast(t("rooms.roomCreated"));
    fetchRooms();
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-800">{t("rooms.allRooms")}</h2>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
        >
          <PlusIcon className="h-5 w-5" />
          {t("rooms.addRoom")}
        </button>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <RoomCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && rooms.length === 0 && <EmptyState />}

      {/* Room Grid */}
      {!isLoading && rooms.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              onClick={() => router.push(`/dashboard/rooms/${room.id}`)}
            />
          ))}
        </div>
      )}

      {/* Add Room Modal */}
      <AddRoomModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleAddSuccess}
      />

      {/* Success Toast */}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
