"use client";

import { useState, useEffect, useCallback, useRef, Fragment } from "react";
import Image from "next/image";
import {
  DocumentMagnifyingGlassIcon,
  DocumentTextIcon,
  CloudArrowUpIcon,
  XMarkIcon,
  TrashIcon,
  PhotoIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Room, MeterReading } from "@/types";

// --- Types ---

type ScanMode = "single_room" | "full_page";

interface ExtractedReading {
  room_number: string;
  electric_reading: number | null;
  water_reading: number | null;
  confidence: number;
}

interface VerificationRow {
  id: string; // client-side key
  room_id: string;
  room_number: string;
  electric_reading: string;
  water_reading: string;
  previous_electric: number | null;
  previous_water: number | null;
}

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

// --- Toast ---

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

// --- Main Page ---

export default function ScanPage() {
  const { t, te } = useLocaleStore();

  // Mode
  const [mode, setMode] = useState<ScanMode>("full_page");

  // Upload
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Processing
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [scanImageUrl, setScanImageUrl] = useState<string | null>(null);

  // Verification
  const [rows, setRows] = useState<VerificationRow[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Error / Toast
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error";
  } | null>(null);

  // --- Fetch rooms on mount ---
  const fetchRooms = useCallback(async () => {
    try {
      const res = await api.get<Room[]>("/api/rooms");
      setRooms(res.data);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  // --- File handling ---
  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    const allowed = ["image/jpeg", "image/jpg", "image/png"];
    if (!allowed.includes(file.type)) {
      setToast({
        message: t("scan.onlyImages"),
        variant: "error",
      });
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setErrorBanner(null);
    // Clear previous results
    setRows([]);
    setScanImageUrl(null);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelect(file);
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    handleFileSelect(file);
  };

  // --- Fetch previous readings for a room ---
  const fetchPreviousReading = async (
    roomId: string
  ): Promise<MeterReading | null> => {
    try {
      const res = await api.get<MeterReading | null>(
        `/api/meter-readings/latest`,
        { params: { room_id: roomId } }
      );
      return res.data;
    } catch {
      return null;
    }
  };

  // --- Extract ---
  const handleExtract = async () => {
    if (!selectedFile) return;
    setIsExtracting(true);
    setExtractProgress(10);
    setErrorBanner(null);

    try {
      const formData = new FormData();
      formData.append("image", selectedFile);
      formData.append("mode", mode);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setExtractProgress((prev) => Math.min(prev + 8, 90));
      }, 500);

      const res = await api.post<{
        mode: string;
        scan_image_url: string;
        readings: ExtractedReading[];
      }>("/api/scan/extract", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      clearInterval(progressInterval);
      setExtractProgress(95);

      setScanImageUrl(res.data.scan_image_url);

      // Map extracted readings to verification rows
      const extracted = res.data.readings;
      const newRows: VerificationRow[] = [];

      for (const reading of extracted) {
        // Try to match room_number to an existing room (flexible matching)
        const extractedNum = reading.room_number.replace(/[^0-9]/g, "");
        const matchedRoom = rooms.find(
          (r) =>
            r.room_number === reading.room_number ||
            r.room_number === extractedNum ||
            r.room_number.replace(/[^0-9]/g, "") === extractedNum
        );
        const roomId = matchedRoom?.id ?? "";

        let prevElectric: number | null = null;
        let prevWater: number | null = null;

        if (roomId) {
          const prev = await fetchPreviousReading(roomId);
          if (prev) {
            prevElectric = Number(prev.electric_reading);
            prevWater = Number(prev.water_reading);
          }
        }

        newRows.push({
          id: generateId(),
          room_id: roomId,
          room_number: reading.room_number,
          electric_reading:
            reading.electric_reading != null
              ? String(reading.electric_reading)
              : "",
          water_reading:
            reading.water_reading != null
              ? String(reading.water_reading)
              : "",
          previous_electric: prevElectric,
          previous_water: prevWater,
        });
      }

      setRows(newRows);
      setExtractProgress(100);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setErrorBanner(
        te(error.response?.data?.detail) ||
          t("scan.failedExtract")
      );
    } finally {
      setIsExtracting(false);
      setExtractProgress(0);
    }
  };

  // --- Row handlers ---
  const handleRowChange = async (
    rowId: string,
    field: keyof VerificationRow,
    value: string
  ) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== rowId) return row;
        const updated = { ...row, [field]: value };

        // If changing room_id, fetch previous reading
        if (field === "room_id" && value) {
          const matchedRoom = rooms.find((r) => r.id === value);
          if (matchedRoom) {
            updated.room_number = matchedRoom.room_number;
          }
          // Fetch previous async
          fetchPreviousReading(value).then((prev) => {
            setRows((current) =>
              current.map((r) =>
                r.id === rowId
                  ? {
                      ...r,
                      previous_electric: prev
                        ? Number(prev.electric_reading)
                        : null,
                      previous_water: prev
                        ? Number(prev.water_reading)
                        : null,
                    }
                  : r
              )
            );
          });
        }

        return updated;
      })
    );
  };

  const handleDeleteRow = (rowId: string) => {
    setRows((prev) => prev.filter((row) => row.id !== rowId));
  };

  // --- Save Readings ---
  const handleSave = async () => {
    // Validate all rows
    const invalid = rows.find(
      (r) => !r.room_id || !r.electric_reading || !r.water_reading
    );
    if (invalid) {
      setErrorBanner(
        t("scan.validationError")
      );
      return;
    }

    setIsSaving(true);
    setErrorBanner(null);

    try {
      const today = new Date().toISOString().slice(0, 10);
      const payload = {
        readings: rows.map((r) => ({
          room_id: r.room_id,
          reading_date: today,
          electric_reading: parseFloat(r.electric_reading),
          water_reading: parseFloat(r.water_reading),
          scan_image_url: scanImageUrl,
        })),
      };

      await api.post("/api/meter-readings", payload);
      setToast({ message: t("scan.readingsSaved"), variant: "success" });

      // Reset form
      setRows([]);
      handleRemoveFile();
      setScanImageUrl(null);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { detail?: string } } };
      setErrorBanner(
        te(error.response?.data?.detail) ||
          t("scan.failedSave")
      );
    } finally {
      setIsSaving(false);
    }
  };

  // --- Render ---
  return (
    <div className="mx-auto max-w-4xl">
      <h2 className="mb-6 text-xl font-semibold text-gray-800">
        {t("scan.title")}
      </h2>

      {/* Error Banner */}
      {errorBanner && (
        <div className="mb-4 flex items-center justify-between rounded-md bg-red-50 p-4">
          <p className="text-sm text-red-700">{errorBanner}</p>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="ml-4 text-red-500 hover:text-red-700"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Mode Selector */}
      <div className="mb-6">
        <label className="mb-2 block text-sm font-medium text-gray-700">
          {t("scan.scanMode")}
        </label>
        <div className="inline-flex rounded-lg border border-gray-300 bg-white">
          <button
            type="button"
            onClick={() => setMode("single_room")}
            className={`inline-flex items-center gap-2 rounded-l-lg px-4 py-2 text-sm font-medium transition ${
              mode === "single_room"
                ? "bg-primary-600 text-white"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            <DocumentMagnifyingGlassIcon className="h-5 w-5" />
            {t("scan.singleRoom")}
          </button>
          <button
            type="button"
            onClick={() => setMode("full_page")}
            className={`inline-flex items-center gap-2 rounded-r-lg px-4 py-2 text-sm font-medium transition ${
              mode === "full_page"
                ? "bg-primary-600 text-white"
                : "text-gray-700 hover:bg-gray-50"
            }`}
          >
            <DocumentTextIcon className="h-5 w-5" />
            {t("scan.fullPage")}
          </button>
        </div>
      </div>

      {/* Upload Zone */}
      <div className="mb-6">
        {!selectedFile ? (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleBrowseClick}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 transition ${
              isDragOver
                ? "border-primary-500 bg-primary-50"
                : "border-gray-300 bg-white hover:border-gray-400"
            }`}
          >
            <CloudArrowUpIcon
              className={`mb-3 h-12 w-12 ${isDragOver ? "text-primary-500" : "text-gray-400"}`}
            />
            <p className="text-sm font-medium text-gray-700">
              {t("scan.dropOrBrowse")}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {t("scan.acceptedFormats")}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png"
              className="hidden"
              onChange={handleInputChange}
            />
          </div>
        ) : (
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex items-start gap-4">
              {previewUrl && (
                <div className="relative h-48 w-48 flex-shrink-0">
                  <Image
                    src={previewUrl}
                    alt="Preview"
                    fill
                    className="rounded-md border border-gray-200 object-contain"
                    unoptimized
                  />
                </div>
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <PhotoIcon className="h-5 w-5 text-gray-500" />
                  <span className="text-sm font-medium text-gray-700">
                    {selectedFile.name}
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  className="mt-3 inline-flex items-center gap-1 rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-50"
                >
                  <XMarkIcon className="h-4 w-4" />
                  {t("scan.remove")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Upload & Extract Button */}
      {selectedFile && rows.length === 0 && (
        <div className="mb-6">
          <button
            type="button"
            onClick={handleExtract}
            disabled={isExtracting}
            className="inline-flex items-center gap-2 rounded-md bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExtracting ? (
              <Fragment>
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
                {t("scan.extracting")}
              </Fragment>
            ) : (
              <Fragment>
                <CloudArrowUpIcon className="h-5 w-5" />
                {t("scan.uploadExtract")}
              </Fragment>
            )}
          </button>

          {/* Progress Bar */}
          {isExtracting && (
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full rounded-full bg-primary-600 transition-all duration-300"
                style={{ width: `${extractProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Verification Table */}
      {rows.length > 0 && (
        <div className="mb-6 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-4 py-3">
            <h3 className="text-base font-semibold text-gray-800">
              {t("scan.verifyTitle")}
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              {t("scan.verifyDesc")}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("scan.headerNumber")}
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("scan.headerRoom")}
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("scan.headerElectric")}
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("scan.headerWater")}
                  </th>
                  <th className="px-3 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                    {t("scan.headerActions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {rows.map((row, index) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    {/* Row Number */}
                    <td className="whitespace-nowrap px-3 py-3 text-sm text-gray-500">
                      {index + 1}
                    </td>

                    {/* Room Dropdown */}
                    <td className="px-3 py-3">
                      <select
                        value={row.room_id}
                        onChange={(e) =>
                          handleRowChange(row.id, "room_id", e.target.value)
                        }
                        className="w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      >
                        <option value="">{t("scan.selectRoom")}</option>
                        {rooms.map((room) => (
                          <option key={room.id} value={room.id}>
                            {t("rooms.roomNumber", { number: room.room_number })}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Electric Reading */}
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="0.01"
                        value={row.electric_reading}
                        onChange={(e) =>
                          handleRowChange(
                            row.id,
                            "electric_reading",
                            e.target.value
                          )
                        }
                        className={`w-full rounded-md border px-2 py-1.5 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 ${
                          row.previous_electric != null && row.electric_reading && parseFloat(row.electric_reading) === row.previous_electric
                            ? "border-amber-400 bg-amber-50"
                            : "border-gray-300"
                        }`}
                        placeholder="kWh"
                      />
                      {row.previous_electric != null && (
                        <>
                          <p className="mt-1 text-xs text-gray-400">
                            {t("scan.previous", { value: row.previous_electric })}
                          </p>
                          {row.electric_reading && parseFloat(row.electric_reading) > row.previous_electric && (
                            <p className="text-xs font-medium text-green-600">
                              {t("scan.usage", { value: parseFloat(row.electric_reading) - row.previous_electric })}
                            </p>
                          )}
                          {row.electric_reading && parseFloat(row.electric_reading) === row.previous_electric && (
                            <p className="text-xs font-medium text-amber-600">
                              {t("scan.sameAsPrevious")}
                            </p>
                          )}
                        </>
                      )}
                    </td>

                    {/* Water Reading */}
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="0.01"
                        value={row.water_reading}
                        onChange={(e) =>
                          handleRowChange(
                            row.id,
                            "water_reading",
                            e.target.value
                          )
                        }
                        className={`w-full rounded-md border px-2 py-1.5 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 ${
                          row.previous_water != null && row.water_reading && parseFloat(row.water_reading) === row.previous_water
                            ? "border-amber-400 bg-amber-50"
                            : "border-gray-300"
                        }`}
                        placeholder="m3"
                      />
                      {row.previous_water != null && (
                        <>
                          <p className="mt-1 text-xs text-gray-400">
                            {t("scan.previous", { value: row.previous_water })}
                          </p>
                          {row.water_reading && parseFloat(row.water_reading) > row.previous_water && (
                            <p className="text-xs font-medium text-green-600">
                              {t("scan.usage", { value: parseFloat(row.water_reading) - row.previous_water })}
                            </p>
                          )}
                          {row.water_reading && parseFloat(row.water_reading) === row.previous_water && (
                            <p className="text-xs font-medium text-amber-600">
                              {t("scan.sameAsPrevious")}
                            </p>
                          )}
                        </>
                      )}
                    </td>

                    {/* Delete */}
                    <td className="whitespace-nowrap px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="rounded-md p-1.5 text-red-500 transition hover:bg-red-50 hover:text-red-700"
                        title={t("scan.removeRow")}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Save Readings Button */}
          <div className="border-t border-gray-200 px-4 py-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || rows.length === 0}
              className="inline-flex items-center gap-2 rounded-md bg-green-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <Fragment>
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
                  {t("scan.saving")}
                </Fragment>
              ) : (
                t("scan.saveReadings")
              )}
            </button>
          </div>
        </div>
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
