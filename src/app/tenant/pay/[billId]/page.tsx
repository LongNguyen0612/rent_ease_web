"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeftIcon,
  BanknotesIcon,
  CreditCardIcon,
  ClipboardDocumentIcon,
  CheckIcon,
  XMarkIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowUpTrayIcon,
} from "@heroicons/react/24/outline";
import api from "@/lib/api";
import { useLocaleStore } from "@/stores/locale-store";
import type { Bill } from "@/types";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface BankAccount {
  landlord_id: string;
  bank_account_number: string;
  bank_name: string;
  landlord_name: string;
}

interface QrData {
  bill_id: string;
  bank_accounts: BankAccount[];
  selected: {
    bank_account_number: string;
    bank_name: string;
    landlord_name: string;
  };
  amount: number;
  transfer_content: string;
}

interface UploadProofResult {
  message: string;
  bill_id: string;
  status: string;
  payment_proof_url: string;
  ai_verification: {
    is_transfer?: boolean;
    confidence?: number;
    [key: string]: unknown;
  };
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function buildVietQrUrl(bank: { bank_name: string; bank_account_number: string; landlord_name: string }, amount: number, transferContent: string): string {
  const amt = Math.round(amount);
  const content = encodeURIComponent(transferContent);
  const accountName = encodeURIComponent(bank.landlord_name);
  return `https://img.vietqr.io/image/${bank.bank_name}-${bank.bank_account_number}-compact2.jpg?amount=${amt}&addInfo=${content}&accountName=${accountName}`;
}

/* ------------------------------------------------------------------ */
/*  Copy-to-clipboard button                                           */
/* ------------------------------------------------------------------ */

function CopyButton({ text, label }: { text: string; label: string }) {
  const { t } = useLocaleStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-blue-600 transition hover:bg-blue-50"
      title={`Copy ${label}`}
    >
      {copied ? (
        <>
          <CheckIcon className="h-3.5 w-3.5 text-green-600" />
          <span className="text-green-600">{t("pay.copied")}</span>
        </>
      ) : (
        <>
          <ClipboardDocumentIcon className="h-3.5 w-3.5" />
          {t("pay.copy")}
        </>
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Cash confirmation dialog                                           */
/* ------------------------------------------------------------------ */

function CashConfirmDialog({
  onConfirm,
  onCancel,
  loading,
}: {
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const { t } = useLocaleStore();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold text-gray-800">
          {t("pay.confirmCashPayment")}
        </h3>
        <p className="mt-2 text-sm text-gray-600">
          {t("pay.cashConfirmMsg")}
        </p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-lg border-0 ring-1 ring-inset ring-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            {t("pay.cancel")}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
          >
            {loading ? t("pay.marking") : t("pay.confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function TenantPayPage() {
  const params = useParams();
  const router = useRouter();
  const { t, n } = useLocaleStore();
  const billId = params.billId as string;
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Core state
  const [bill, setBill] = useState<Bill | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cash payment
  const [showCashDialog, setShowCashDialog] = useState(false);
  const [marking, setMarking] = useState(false);
  const [cashSuccess, setCashSuccess] = useState(false);

  // Bank transfer / QR
  const [showBankTransfer, setShowBankTransfer] = useState(false);
  const [qrData, setQrData] = useState<QrData | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [selectedBank, setSelectedBank] = useState<BankAccount | null>(null);

  // Upload proof
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadProofResult | null>(
    null
  );

  // Load bill
  useEffect(() => {
    async function load() {
      try {
        const res = await api.get<Bill>(`/api/bills/${billId}`);
        setBill(res.data);
        if (res.data.status !== "UNPAID") {
          setError(t("pay.notUnpaid"));
        }
      } catch {
        setError(t("pay.failedLoadBill"));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [billId]);

  // Load QR data when bank transfer is selected
  const loadQrData = useCallback(async () => {
    setQrLoading(true);
    setError(null);
    try {
      const res = await api.get<QrData>(`/api/bills/${billId}/qr`);
      setQrData(res.data);
    } catch {
      setError(t("pay.failedLoadQr"));
    } finally {
      setQrLoading(false);
    }
  }, [billId]);

  // Cash payment handler
  const handleCashConfirm = async () => {
    setMarking(true);
    setError(null);
    try {
      await api.post(`/api/bills/${billId}/mark-pending`, {
        payment_method: "cash",
      });
      setShowCashDialog(false);
      setCashSuccess(true);
      setTimeout(() => router.push("/tenant/bills"), 1500);
    } catch {
      setError(t("pay.failedMark"));
    } finally {
      setMarking(false);
    }
  };

  // Bank transfer selection
  const handleBankTransfer = () => {
    setShowBankTransfer(true);
    loadQrData();
  };

  // File selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError(t("pay.invalidImageType"));
      return;
    }

    setProofFile(file);
    setError(null);
    setUploadResult(null);

    // Create preview
    const reader = new FileReader();
    reader.onload = (ev) => {
      setProofPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Remove selected file
  const handleRemoveFile = () => {
    setProofFile(null);
    setProofPreview(null);
    setUploadResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Upload proof
  const handleUploadProof = async () => {
    if (!proofFile) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("image", proofFile);
      const res = await api.post<UploadProofResult>(
        `/api/bills/${billId}/upload-proof`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      setUploadResult(res.data);
    } catch {
      setError(t("pay.failedUpload"));
    } finally {
      setUploading(false);
    }
  };

  // Determine if verification was successful
  const isVerified =
    uploadResult?.ai_verification?.is_transfer === true &&
    (uploadResult?.ai_verification?.confidence ?? 0) >= 0.5;

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <div className="h-10 animate-pulse rounded bg-gray-200" />
        <div className="h-48 animate-pulse rounded-lg bg-gray-200" />
      </div>
    );
  }

  if (error && !bill) {
    return (
      <div className="mx-auto max-w-lg">
        <button
          onClick={() => router.push("/tenant/bills")}
          className="mb-4 flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {t("pay.backToBills")}
        </button>
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      </div>
    );
  }

  if (cashSuccess) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="rounded-xl bg-green-50 p-6 text-center shadow-sm">
          <CheckCircleIcon className="mx-auto mb-2 h-12 w-12 text-green-600" />
          <p className="text-lg font-semibold text-green-800">
            {t("pay.paymentMarked")}
          </p>
          <p className="mt-1 text-sm text-green-600">
            {t("pay.redirecting")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      {/* Back button */}
      <button
        onClick={() => router.push("/tenant/bills")}
        className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        {t("pay.backToBills")}
      </button>

      {/* Bill Amount */}
      {bill && (
        <div className="rounded-xl bg-primary-50 p-6 text-center shadow-sm">
          <p className="text-sm font-medium text-primary-600">{t("pay.amountDue")}</p>
          <p className="mt-1 text-3xl font-bold text-primary-700">
            {n(bill.total_amount)} VND
          </p>
          <p className="mt-1 text-sm text-primary-500">
            {bill.billing_month} &middot; Room {bill.room_number}
          </p>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Payment method selection (shown when bank transfer is NOT expanded) */}
      {!showBankTransfer && (
        <div className="space-y-4">
          {/* Cash Payment */}
          <button
            onClick={() => setShowCashDialog(true)}
            disabled={bill?.status !== "UNPAID"}
            className="flex w-full items-center gap-4 rounded-xl bg-white p-5 text-left shadow-sm ring-1 ring-inset ring-gray-100 transition hover:ring-green-300 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100">
              <BanknotesIcon className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-800">{t("pay.cashPayment")}</p>
              <p className="text-sm text-gray-500">
                {t("pay.cashDesc")}
              </p>
            </div>
          </button>

          {/* Bank Transfer */}
          <button
            onClick={handleBankTransfer}
            disabled={bill?.status !== "UNPAID"}
            className="flex w-full items-center gap-4 rounded-xl bg-white p-5 text-left shadow-sm ring-1 ring-inset ring-gray-100 transition hover:ring-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100">
              <CreditCardIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-800">{t("pay.bankTransfer")}</p>
              <p className="text-sm text-gray-500">
                {t("pay.bankTransferDesc")}
              </p>
            </div>
          </button>
        </div>
      )}

      {/* Bank Transfer expanded section */}
      {showBankTransfer && (
        <div className="space-y-6">
          {/* Back to method selection */}
          <button
            onClick={() => {
              setShowBankTransfer(false);
              setProofFile(null);
              setProofPreview(null);
              setUploadResult(null);
              setError(null);
            }}
            className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            {t("pay.chooseAnother")}
          </button>

          {qrLoading && (
            <div className="space-y-4">
              <div className="mx-auto h-64 w-64 animate-pulse rounded-lg bg-gray-200" />
              <div className="space-y-2">
                <div className="h-5 animate-pulse rounded bg-gray-200" />
                <div className="h-5 animate-pulse rounded bg-gray-200" />
              </div>
            </div>
          )}

          {/* Bank account selection */}
          {qrData && !qrLoading && !selectedBank && (
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-base font-semibold text-gray-800">
                {t("pay.selectBankAccount")}
              </h3>
              <div className="space-y-3">
                {qrData.bank_accounts.map((bank) => (
                  <button
                    key={bank.landlord_id}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className="flex w-full items-center gap-4 rounded-xl p-4 text-left ring-1 ring-inset ring-gray-200 transition hover:bg-primary-50 hover:ring-primary-300"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-sm font-bold text-blue-700">
                      {bank.bank_name}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900">{bank.landlord_name}</p>
                      <p className="text-xs text-gray-500">{bank.bank_name} — {bank.bank_account_number}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* QR code for selected bank */}
          {qrData && !qrLoading && selectedBank && (
            <>
              {/* Change bank button */}
              <button
                type="button"
                onClick={() => setSelectedBank(null)}
                className="mb-2 inline-flex items-center gap-1.5 text-sm text-primary-600 hover:underline"
              >
                <ArrowLeftIcon className="h-4 w-4" />
                {t("pay.changeBank")}
              </button>

              {/* QR Code Image */}
              <div className="rounded-xl bg-white p-6 text-center shadow-sm">
                <h3 className="mb-4 text-base font-semibold text-gray-800">
                  {t("pay.scanQrToPay")}
                </h3>
                <div className="mx-auto mb-4 flex items-center justify-center">
                  <Image
                    src={buildVietQrUrl(selectedBank, qrData.amount, qrData.transfer_content)}
                    alt="VietQR Payment Code"
                    width={280}
                    height={280}
                    className="rounded-lg"
                    unoptimized
                  />
                </div>
              </div>

              {/* Bank details */}
              <div className="rounded-xl bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-gray-700">
                  {t("pay.bankTransferDetails")}
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500">{t("pay.bankNameLabel")}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedBank.bank_name}
                      </p>
                    </div>
                    <CopyButton text={selectedBank.bank_name} label="bank name" />
                  </div>
                  <div className="border-t border-gray-100" />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500">{t("pay.accountNumberLabel")}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedBank.bank_account_number}
                      </p>
                    </div>
                    <CopyButton
                      text={selectedBank.bank_account_number}
                      label="account number"
                    />
                  </div>
                  <div className="border-t border-gray-100" />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500">{t("pay.accountNameLabel")}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedBank.landlord_name}
                      </p>
                    </div>
                    <CopyButton
                      text={selectedBank.landlord_name}
                      label="account name"
                    />
                  </div>
                  <div className="border-t border-gray-100" />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500">{t("pay.amountLabel")}</p>
                      <p className="text-sm font-bold text-gray-900">
                        {n(qrData.amount)} VND
                      </p>
                    </div>
                    <CopyButton
                      text={String(Math.round(Number(qrData.amount)))}
                      label="amount"
                    />
                  </div>
                  <div className="border-t border-gray-100" />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500">{t("pay.transferContentLabel")}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {qrData.transfer_content}
                      </p>
                    </div>
                    <CopyButton
                      text={qrData.transfer_content}
                      label="transfer content"
                    />
                  </div>
                </div>
              </div>

              {/* Upload Transfer Proof */}
              <div className="rounded-xl bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-gray-700">
                  {t("pay.uploadTransferProof")}
                </h3>
                <p className="mb-4 text-xs text-gray-500">
                  {t("pay.uploadProofDesc")}
                </p>

                {/* Verification result */}
                {uploadResult && (
                  <div
                    className={`mb-4 rounded-xl p-4 ${
                      isVerified
                        ? "bg-green-50"
                        : "bg-red-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {isVerified ? (
                        <CheckCircleIcon className="h-8 w-8 shrink-0 text-green-600" />
                      ) : (
                        <XCircleIcon className="h-8 w-8 shrink-0 text-red-600" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-semibold ${
                            isVerified ? "text-green-800" : "text-red-800"
                          }`}
                        >
                          {isVerified
                            ? t("pay.verificationSuccess")
                            : t("pay.verificationFailed")}
                        </p>
                        <p
                          className={`text-xs ${
                            isVerified ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {uploadResult.message}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* File input */}
                {!uploadResult && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="proof-upload"
                    />

                    {!proofFile ? (
                      <label
                        htmlFor="proof-upload"
                        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 px-4 py-8 transition hover:border-blue-300 hover:bg-blue-50"
                      >
                        <ArrowUpTrayIcon className="mb-2 h-8 w-8 text-gray-400" />
                        <p className="text-sm font-medium text-gray-600">
                          {t("pay.selectReceiptImage")}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {t("pay.acceptedFormats")}
                        </p>
                      </label>
                    ) : (
                      <div className="space-y-3">
                        {/* Preview */}
                        <div className="relative">
                          {proofPreview && (
                            <div className="relative overflow-hidden rounded-xl">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={proofPreview}
                                alt="Transfer proof preview"
                                className="max-h-48 w-full object-contain"
                              />
                            </div>
                          )}
                          <div className="mt-2 flex items-center justify-between">
                            <p className="truncate text-xs text-gray-500">
                              {proofFile.name}
                            </p>
                            <button
                              onClick={handleRemoveFile}
                              className="flex items-center gap-1 rounded px-2 py-1 text-xs text-red-600 transition hover:bg-red-50"
                            >
                              <XMarkIcon className="h-3.5 w-3.5" />
                              {t("scan.remove")}
                            </button>
                          </div>
                        </div>

                        {/* Upload button */}
                        <button
                          onClick={handleUploadProof}
                          disabled={uploading}
                          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                        >
                          {uploading ? (
                            <>
                              <svg
                                className="h-4 w-4 animate-spin"
                                viewBox="0 0 24 24"
                              >
                                <circle
                                  className="opacity-25"
                                  cx="12"
                                  cy="12"
                                  r="10"
                                  stroke="currentColor"
                                  strokeWidth="4"
                                  fill="none"
                                />
                                <path
                                  className="opacity-75"
                                  fill="currentColor"
                                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                />
                              </svg>
                              {t("pay.uploadingVerifying")}
                            </>
                          ) : (
                            <>
                              <ArrowUpTrayIcon className="h-4 w-4" />
                              {t("pay.uploadVerify")}
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* After successful verification, allow going back to bills */}
                {uploadResult && isVerified && (
                  <button
                    onClick={() => router.push("/tenant/bills")}
                    className="mt-3 w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
                  >
                    {t("pay.backToBills")}
                  </button>
                )}

                {/* After failed verification, allow retrying */}
                {uploadResult && !isVerified && (
                  <button
                    onClick={() => {
                      setUploadResult(null);
                      handleRemoveFile();
                    }}
                    className="mt-3 w-full rounded-lg border-0 ring-1 ring-inset ring-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                  >
                    {t("pay.tryAgain")}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Cash confirmation dialog */}
      {showCashDialog && (
        <CashConfirmDialog
          onConfirm={handleCashConfirm}
          onCancel={() => setShowCashDialog(false)}
          loading={marking}
        />
      )}
    </div>
  );
}
