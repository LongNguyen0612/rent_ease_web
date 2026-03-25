"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  DocumentIcon,
  ArrowTopRightOnSquareIcon,
  ArrowLeftIcon,
  PhotoIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Document as TenantDocument } from "@/types";

function isImageFile(filename: string): boolean {
  return /\.(jpg|jpeg|png|webp|gif)$/i.test(filename);
}

function truncateFilename(filename: string, maxLen = 28): string {
  if (filename.length <= maxLen) return filename;
  const ext = filename.lastIndexOf(".");
  if (ext === -1) return filename.slice(0, maxLen) + "...";
  const name = filename.slice(0, ext);
  const extension = filename.slice(ext);
  const truncLen = maxLen - extension.length - 3;
  return name.slice(0, truncLen) + "..." + extension;
}

const DOC_TYPE_ORDER: TenantDocument["document_type"][] = [
  "cccd_front",
  "cccd_back",
  "temporary_residence",
  "temporary_absence",
  "rental_contract",
];

/* ------------------------------------------------------------------ */
/*  Skeleton                                                           */
/* ------------------------------------------------------------------ */

function DocsSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-xl bg-white p-5 shadow-sm">
          <div className="mb-3 h-5 w-40 rounded bg-gray-200" />
          <div className="h-10 rounded bg-gray-200" />
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function TenantDocumentsPage() {
  const params = useParams();
  const roomId = params.id as string;
  const tenantId = params.tenantId as string;
  const { t } = useLocaleStore();

  const [documents, setDocuments] = useState<TenantDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDocs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get<TenantDocument[]>(
        `/api/landlord/tenants/${tenantId}/documents`,
      );
      setDocuments(res.data);
    } catch {
      setError(t("tenantDocs.failedLoad"));
    } finally {
      setIsLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  // Group by document_type
  const grouped: Record<string, TenantDocument[]> = {};
  for (const doc of documents) {
    if (!grouped[doc.document_type]) {
      grouped[doc.document_type] = [];
    }
    grouped[doc.document_type].push(doc);
  }

  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});

  // Load thumbnails for image documents
  useEffect(() => {
    if (documents.length === 0) return;
    const imageDocs = documents.filter((d) => isImageFile(d.original_filename));
    for (const doc of imageDocs) {
      if (thumbnails[doc.id]) continue;
      api
        .get<{ download_url: string }>(`/api/documents/${doc.id}/download`)
        .then((res) => {
          setThumbnails((prev) => ({ ...prev, [doc.id]: res.data.download_url }));
        })
        .catch(() => {});
    }
  }, [documents]);

  const handleOpenDocument = async (docId: string) => {
    try {
      if (thumbnails[docId]) {
        window.open(thumbnails[docId], "_blank");
        return;
      }
      const res = await api.get<{ download_url: string }>(
        `/api/documents/${docId}/download`,
      );
      window.open(res.data.download_url, "_blank");
    } catch {
      // silently fail
    }
  };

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
            {t("bills.room")}
          </Link>
          <span className="mx-2">/</span>
          <span className="font-medium text-gray-900">{t("tenantDocs.tenantDocuments")}</span>
        </nav>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-800">
          {t("tenantDocs.tenantDocuments")}
        </h2>
        <Link
          href={`/dashboard/rooms/${roomId}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {t("tenantDocs.backToRoom")}
        </Link>
      </div>

      {isLoading && <DocsSkeleton />}

      {!isLoading && error && (
        <div className="rounded-lg bg-red-50 p-6 text-center">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {!isLoading && !error && documents.length === 0 && (
        <div className="rounded-xl bg-white py-12 text-center shadow-sm">
          <DocumentIcon className="mx-auto h-12 w-12 text-gray-300" />
          <p className="mt-3 text-sm text-gray-500">
            {t("tenantDocs.noDocuments")}
          </p>
        </div>
      )}

      {!isLoading && !error && documents.length > 0 && (
        <div className="space-y-6">
          {DOC_TYPE_ORDER.filter((type) => grouped[type]).map((type) => (
            <div key={type} className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">
                {t("docTypes." + type)}
              </h3>
              <div className="space-y-3">
                {grouped[type].map((doc) => {
                  const isImage = isImageFile(doc.original_filename);
                  const thumbUrl = thumbnails[doc.id];
                  return (
                    <div
                      key={doc.id}
                      className="overflow-hidden rounded-xl bg-white shadow-sm transition hover:shadow-md"
                    >
                      {/* Image thumbnail */}
                      {isImage && thumbUrl && (
                        <button
                          type="button"
                          onClick={() => handleOpenDocument(doc.id)}
                          className="block w-full"
                        >
                          <div className="relative aspect-[16/9] w-full bg-gray-100">
                            <img
                              src={thumbUrl}
                              alt={doc.original_filename}
                              className="h-full w-full object-contain"
                            />
                          </div>
                        </button>
                      )}
                      {isImage && !thumbUrl && (
                        <div className="flex aspect-[16/9] w-full items-center justify-center bg-gray-50">
                          <PhotoIcon className="h-10 w-10 animate-pulse text-gray-300" />
                        </div>
                      )}

                      {/* File info + action */}
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <DocumentIcon className="h-5 w-5 shrink-0 text-gray-400" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-900" title={doc.original_filename}>
                              {truncateFilename(doc.original_filename)}
                            </p>
                            <p className="text-xs text-gray-500">
                              {t("tenantDocs.uploaded")}{" "}
                              {new Date(doc.uploaded_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenDocument(doc.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                        >
                          <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
                          {t("tenantDocs.open")}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
