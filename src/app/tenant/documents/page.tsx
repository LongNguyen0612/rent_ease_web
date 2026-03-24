"use client";

import { useState, useEffect, useRef } from "react";
import {
  DocumentTextIcon,
  ArrowUpTrayIcon,
  ArrowTopRightOnSquareIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Document } from "@/types";

/* ------------------------------------------------------------------ */
/*  Types & constants                                                  */
/* ------------------------------------------------------------------ */

type DocType = Document["document_type"];

const DOCUMENT_TYPES: { type: DocType; labelKey: string }[] = [
  { type: "cccd_front", labelKey: "docTypes.cccd_front" },
  { type: "cccd_back", labelKey: "docTypes.cccd_back" },
  { type: "temporary_residence", labelKey: "docTypes.temporary_residence" },
  { type: "temporary_absence", labelKey: "docTypes.temporary_absence" },
  { type: "rental_contract", labelKey: "docTypes.rental_contract" },
];

const ACCEPTED_TYPES = ".jpg,.jpeg,.png,.pdf";
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/* ------------------------------------------------------------------ */
/*  Document Group Component                                           */
/* ------------------------------------------------------------------ */

function DocumentGroup({
  type,
  label,
  documents,
  onUploadDone,
}: {
  type: DocType;
  label: string;
  documents: Document[];
  onUploadDone: () => void;
}) {
  const { t } = useLocaleStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input
    if (fileRef.current) fileRef.current.value = "";

    // Validate size
    if (file.size > MAX_FILE_SIZE) {
      setToast({ type: "error", message: t("tenantDocuments.fileTooLarge") });
      return;
    }

    // Validate type
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["jpg", "jpeg", "png", "pdf"].includes(ext)) {
      setToast({
        type: "error",
        message: t("tenantDocuments.invalidFileType"),
      });
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("document_type", type);

      await api.post("/api/documents/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setProgress(
              Math.round((progressEvent.loaded * 100) / progressEvent.total),
            );
          }
        },
      });

      setToast({ type: "success", message: t("tenantDocuments.uploaded") });
      onUploadDone();
    } catch {
      setToast({ type: "error", message: t("tenantDocuments.failedUpload") });
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleOpenDocument = async (docId: string) => {
    try {
      const res = await api.get<{ download_url: string }>(
        `/api/documents/${docId}/download`,
      );
      window.open(res.data.download_url, "_blank");
    } catch {
      // Silently fail
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
        <h3 className="text-sm font-semibold text-gray-800">{label}</h3>
        <label className="cursor-pointer">
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_TYPES}
            className="hidden"
            onChange={handleUpload}
            disabled={uploading}
          />
          <span className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-primary-700 disabled:opacity-50">
            <ArrowUpTrayIcon className="h-3.5 w-3.5" />
            {t("tenantDocuments.upload")}
          </span>
        </label>
      </div>

      {/* Upload progress bar */}
      {uploading && (
        <div className="px-5 pt-3">
          <div className="h-2 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-primary-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-gray-500">{t("tenantDocuments.percentUploaded", { percent: progress })}</p>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={`mx-5 mt-3 flex items-center gap-2 rounded-md p-2 text-xs ${
            toast.type === "success"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircleIcon className="h-4 w-4" />
          ) : (
            <ExclamationCircleIcon className="h-4 w-4" />
          )}
          {toast.message}
        </div>
      )}

      {/* Document list */}
      <div className="divide-y divide-gray-100">
        {documents.length === 0 ? (
          <div className="px-5 py-4 text-center text-xs text-gray-400">
            {t("tenantDocuments.noDocuments")}
          </div>
        ) : (
          documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between px-5 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-800">
                  {doc.original_filename}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(doc.uploaded_at).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => handleOpenDocument(doc.id)}
                className="ml-3 flex items-center gap-1 text-xs font-medium text-primary-600 hover:text-primary-700"
              >
                <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
                {t("tenantDocuments.open")}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function TenantDocumentsPage() {
  const { t } = useLocaleStore();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = async () => {
    try {
      const res = await api.get<Document[]>("/api/documents");
      setDocuments(res.data);
    } catch {
      setError(t("tenantDocs.failedLoad"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-gray-200" />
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

  // Group documents by type
  const grouped = DOCUMENT_TYPES.map(({ type, labelKey }) => ({
    type,
    labelKey,
    documents: documents.filter((d) => d.document_type === type),
  }));

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-800">
        <DocumentTextIcon className="mr-2 inline h-5 w-5 text-primary-500" />
        {t("tenantDocuments.myDocuments")}
      </h2>
      {grouped.map((group) => (
        <DocumentGroup
          key={group.type}
          type={group.type}
          label={t(group.labelKey)}
          documents={group.documents}
          onUploadDone={loadDocuments}
        />
      ))}
    </div>
  );
}
