"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  DocumentIcon,
  ArrowTopRightOnSquareIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Document as TenantDocument } from "@/types";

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
        <div key={i} className="rounded-lg bg-white p-5 shadow-sm">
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

  const handleOpenDocument = async (docId: string) => {
    try {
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
          className="text-sm text-primary-600 hover:underline"
        >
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
        <div className="rounded-lg bg-white py-12 text-center shadow-sm">
          <DocumentIcon className="mx-auto h-12 w-12 text-gray-300" />
          <p className="mt-3 text-sm text-gray-500">
            {t("tenantDocs.noDocuments")}
          </p>
        </div>
      )}

      {!isLoading && !error && documents.length > 0 && (
        <div className="space-y-6">
          {DOC_TYPE_ORDER.filter((type) => grouped[type]).map((type) => (
            <div key={type} className="rounded-lg bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">
                {t("docTypes." + type)}
              </h3>
              <div className="divide-y divide-gray-100">
                {grouped[type].map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <DocumentIcon className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {doc.original_filename}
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
                      className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                      <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
                      {t("tenantDocs.open")}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
