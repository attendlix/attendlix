"use client";

import React, { useMemo, useState } from "react";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Printer,
  Upload,
  Info,
  AlertTriangle,
} from "lucide-react";
import { FeeRecord, PaymentMethod, School, Student, User } from "@/lib/types";
import { getTodayDateStr, submitFeePaymentForVerification } from "@/lib/store";
import { useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import {
  CountUp,
  EmptyState,
  Eyebrow,
  ModalShell,
  Reveal,
  SectionCard,
} from "@/components/principal/ui";
import {
  computeFeeDueDate,
  formatPkDate,
  getDaysUntilDue,
  humanizeFeeStatus,
  humanizePaymentMethod,
  sortAndDedupeFees,
  translateMonthName,
} from "@/lib/studentData";

interface FeesTabProps {
  user: User;
  student: Student;
  school: School | null;
  feeRecords: FeeRecord[];
  initialPayRecord?: FeeRecord | null;
  onConsumePaySignal?: () => void;
  onOpenReceipt: (record: FeeRecord) => void;
  onFeeSubmitted: () => void;
  onShowToast: (message: string) => void;
}

export default function FeesTab({
  user,
  student,
  school,
  feeRecords,
  initialPayRecord,
  onConsumePaySignal,
  onOpenReceipt,
  onFeeSubmitted,
  onShowToast,
}: FeesTabProps) {
  const { isRtl } = useLanguage();
  const { notify } = useNotifications();

  const [payModalRecord, setPayModalRecord] = useState<FeeRecord | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("JAZZCASH");
  const [senderName, setSenderName] = useState(
    (user.name || "").replace(/\(Parent\)/gi, "").trim()
  );
  const [senderNumber, setSenderNumber] = useState(user.phone || "");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialPayRecord) {
      setPayModalRecord(initialPayRecord);
      setFormError(null);
      setUploadNotice(false);
      onConsumePaySignal?.();
    }
  }, [initialPayRecord, onConsumePaySignal]);

  const sortedFees = useMemo(() => sortAndDedupeFees(feeRecords), [feeRecords]);
  const todayStr = getTodayDateStr();

  const unpaidRecords = useMemo(
    () => sortedFees.filter((f) => f.status === "UNPAID" || f.status === "REJECTED"),
    [sortedFees]
  );

  const outstandingAmount = useMemo(
    () => unpaidRecords.reduce((s, r) => s + (Number(r.amount) || 0), 0),
    [unpaidRecords]
  );

  const nextDueRecord = unpaidRecords[0] || sortedFees.find((f) => f.status === "PENDING_VERIFICATION") || null;
  const nextDueDate = nextDueRecord ? computeFeeDueDate(nextDueRecord.month, nextDueRecord.year) : "";
  const daysLeft = nextDueDate ? getDaysUntilDue(nextDueDate, todayStr) : 0;

  const copyText = (val: string, key: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalRecord) return;
    setFormError(null);

    if (!senderName.trim()) {
      setFormError(isRtl ? "بھیجنے والے کا نام درج کریں۔" : "Please enter sender name.");
      return;
    }
    if (method !== "CASH" && !reference.trim()) {
      setFormError(
        isRtl
          ? "ٹرانزیکشن آئی ڈی یا ریفرنس نمبر درج کریں۔"
          : "Please enter Transaction ID / Reference number."
      );
      return;
    }

    const composedNote = [
      senderName.trim() ? `Sender: ${senderName.trim()}` : "",
      senderNumber.trim() ? `Phone: ${senderNumber.trim()}` : "",
      note.trim(),
    ]
      .filter(Boolean)
      .join(" • ");

    const res = submitFeePaymentForVerification(user.school_id, student.id, {
      recordId: payModalRecord.id,
      month: payModalRecord.month,
      year: payModalRecord.year,
      method,
      reference: reference.trim() || (method === "CASH" ? "Office Cash" : ""),
      note: composedNote,
    });

    if (!res.ok) {
      setFormError(res.error || "Unable to submit payment.");
      return;
    }

    notify({
      title: "Fee Payment Submitted for Verification",
      title_ur: "فیس تصدیق کے لیے بھیج دی گئی",
      message: `${student.name} submitted PKR ${payModalRecord.amount.toLocaleString()} (${payModalRecord.month} ${payModalRecord.year}) via ${humanizePaymentMethod(method, false)}.`,
      message_ur: `${student.name} نے ${translateMonthName(payModalRecord.month, true)} کی فیس تصدیق کے لیے بھیجی ہے۔`,
      type: "INFO",
      category: "FEE",
      target_role: "PRINCIPAL",
    });

    notify({
      title: "Submission Received — Under Review",
      title_ur: "درخواست موصول — تصدیق زیرِ التواء",
      message: `Your payment details for ${payModalRecord.month} ${payModalRecord.year} are now under school verification.`,
      message_ur: `${translateMonthName(payModalRecord.month, true)} کی فیس اسکول تصدیق کے بعد ادا شدہ ہو گی۔`,
      type: "INFO",
      category: "FEE",
      target_role: "STUDENT_PARENT",
      target_user_id: user.id,
      initialRead: true,
      showToast: false,
    });

    setPayModalRecord(null);
    setReference("");
    setNote("");
    onFeeSubmitted();
    onShowToast(
      isRtl ? "فیس کی تفصیلات تصدیق کے لیے بھیج دی گئیں ✓" : "Payment submitted for review ✓"
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Outstanding Balance Hero */}
      <Reveal index={0}>
        <SectionCard className="bg-gradient-to-br from-[#052E2B] to-[#064E3B] text-white border-emerald-800/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-emerald-200">
                {isRtl ? "واجب الادا بیلنس" : "OUTSTANDING BALANCE"}
              </p>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-3xl sm:text-4xl font-extrabold text-white" dir="ltr">
                  PKR <CountUp value={outstandingAmount} />
                </span>
                {outstandingAmount === 0 && (
                  <span className="px-3 py-1 rounded-full bg-[#10B981] text-[#052E2B] text-xs font-extrabold">
                    {isRtl ? "تمام فیس ادا ✓" : "All paid ✓"}
                  </span>
                )}
              </div>

              {nextDueRecord && (nextDueRecord.status === "UNPAID" || nextDueRecord.status === "REJECTED") && (
                <p className="text-sm text-emerald-100/90">
                  {translateMonthName(nextDueRecord.month, isRtl)} {nextDueRecord.year} •{" "}
                  {isRtl ? "آخری تاریخ:" : "Due"} {formatPkDate(nextDueDate, isRtl)} (
                  {daysLeft < 0
                    ? isRtl
                      ? `${Math.abs(daysLeft)} دن تاخیر`
                      : `${Math.abs(daysLeft)}d overdue`
                    : daysLeft === 0
                    ? isRtl
                      ? "آج آخری دن"
                      : "due today"
                    : isRtl
                    ? `${daysLeft} دن باقی`
                    : `${daysLeft}d left`}
                  )
                </p>
              )}
            </div>

            {unpaidRecords[0] && (
              <button
                type="button"
                onClick={() => {
                  setPayModalRecord(unpaidRecords[0]);
                  setFormError(null);
                  setUploadNotice(false);
                }}
                className="w-full sm:w-auto px-6 py-3 min-h-[48px] rounded-full bg-[#10B981] hover:bg-emerald-400 text-[#052E2B] text-sm font-extrabold cursor-pointer flex-shrink-0"
              >
                {isRtl ? "فیس ادا / جمع کروائیں" : "Submit Payment"}
              </button>
            )}
          </div>
        </SectionCard>
      </Reveal>

      {/* Invoices List (One invoice per month, sorted newest first) */}
      <Reveal index={1}>
        <div className="space-y-3">
          <Eyebrow className="px-1">
            {isRtl ? "ماہانہ فیس واؤچرز" : "MONTHLY INVOICES"}
          </Eyebrow>

          {sortedFees.length === 0 ? (
            <EmptyState
              icon={<CreditCard className="w-6 h-6" />}
              title={isRtl ? "کوئی فیس واؤچر موجود نہیں" : "No fee invoices yet"}
              description={
                isRtl
                  ? "اسکول آفس کی جانب سے واؤچر جاری ہونے پر یہاں نظر آئیں گے۔"
                  : "Monthly vouchers will appear here once issued by the school office."
              }
            />
          ) : (
            sortedFees.map((fee) => {
              const isPaid = fee.status === "PAID";
              const isPending = fee.status === "PENDING_VERIFICATION";
              const isRejected = fee.status === "REJECTED";
              const dueStr = computeFeeDueDate(fee.month, fee.year);

              return (
                <SectionCard
                  key={fee.id}
                  padding="p-4 sm:p-5"
                  className={
                    isPending
                      ? "border-amber-200 bg-amber-50/30"
                      : isRejected
                      ? "border-rose-200 bg-rose-50/30"
                      : ""
                  }
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-extrabold text-[#052E2B]">
                          {translateMonthName(fee.month, isRtl)} {fee.year}
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${
                            isPaid
                              ? "bg-[#ECFDF5] border-emerald-200 text-[#059669]"
                              : isPending
                              ? "bg-amber-100 border-amber-200 text-amber-950"
                              : "bg-rose-50 border-rose-200 text-rose-700"
                          }`}
                        >
                          {humanizeFeeStatus(fee.status, isRtl)}
                        </span>
                      </div>

                      <div className="text-sm text-[#5B6B66] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <strong className="text-[#052E2B] tabular-nums" dir="ltr">
                          PKR {(Number(fee.amount) || 0).toLocaleString()}
                        </strong>
                        <span>•</span>
                        <span>
                          {isRtl ? "آخری تاریخ:" : "Due"} {formatPkDate(dueStr, isRtl)}
                        </span>
                        {isPaid && fee.payment_method && (
                          <>
                            <span>•</span>
                            <span>{humanizePaymentMethod(fee.payment_method, isRtl)}</span>
                          </>
                        )}
                      </div>

                      {/* Verification Timeline when submitted/verified */}
                      {(isPending || isPaid) && (
                        <div className="pt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                          <span className="inline-flex items-center gap-1 text-[#059669]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isRtl ? "جمع شدہ" : "Submitted"}</span>
                          </span>
                          <span className="text-[#5B6B66]">→</span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isPending ? "text-amber-800 font-bold" : "text-[#059669]"
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>{isRtl ? "زیرِ تصدیق" : "Under review"}</span>
                          </span>
                          <span className="text-[#5B6B66]">→</span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isPaid ? "text-[#059669] font-bold" : "text-[#5B6B66]"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isRtl ? "تصدیق شدہ" : "Verified"}</span>
                          </span>
                        </div>
                      )}

                      {isRejected && (
                        <div className="p-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <span>
                            {fee.rejection_reason ||
                              (isRtl
                                ? "ادائیگی کی تصدیق نہ ہو سکی۔ براہ کرم درست ریفرنس کے ساتھ دوبارہ جمع کروائیں۔"
                                : "Could not verify details. Please check reference ID and resubmit.")}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(fee)}
                        className="px-4 py-2.5 min-h-[48px] rounded-full bg-[#F6FAF8] hover:bg-[#ECFDF5] border border-emerald-200 text-xs font-bold text-[#052E2B] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-4 h-4 text-[#059669]" />
                        <span>
                          {isPaid
                            ? isRtl
                              ? "رسید ڈاؤنلوڈ / پرنٹ"
                              : "Receipt"
                            : isRtl
                            ? "چالان دیکھیں"
                            : "View Slip"}
                        </span>
                      </button>

                      {(fee.status === "UNPAID" || isRejected) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayModalRecord(fee);
                            setFormError(null);
                            setUploadNotice(false);
                          }}
                          className="px-5 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold cursor-pointer"
                        >
                          {isRejected
                            ? isRtl
                              ? "دوبارہ جمع کروائیں"
                              : "Resubmit"
                            : isRtl
                            ? "ادائیگی جمع کروائیں"
                            : "Submit Payment"}
                        </button>
                      )}
                    </div>
                  </div>
                </SectionCard>
              );
            })
          )}
        </div>
      </Reveal>

      {/* 360px-Safe Payment Modal (Locked Full Amount + Sticky Submit) */}
      <ModalShell
        open={Boolean(payModalRecord)}
        onClose={() => setPayModalRecord(null)}
        eyebrow={isRtl ? "فیس تصدیق فارم" : "SUBMIT FEE PAYMENT"}
        title={
          payModalRecord
            ? `${translateMonthName(payModalRecord.month, isRtl)} ${payModalRecord.year}`
            : ""
        }
        maxWidth="max-w-lg"
      >
        {payModalRecord && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Locked Full Voucher Amount */}
            <div className="p-3.5 rounded-2xl bg-[#ECFDF5] border border-emerald-200 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#059669]">
                  {isRtl ? "واؤچر کی کل رقم" : "Invoice Amount (Full Payment)"}
                </span>
                <span className="text-lg font-extrabold text-[#052E2B] tabular-nums" dir="ltr">
                  PKR {(Number(payModalRecord.amount) || 0).toLocaleString()}
                </span>
              </div>
              <p className="text-[11px] text-[#5B6B66]">
                {isRtl
                  ? "جزوی ادائیگی ابھی دستیاب نہیں — پوری رقم جمع کرائی جا رہی ہے۔"
                  : "Partial payments are not supported yet — submitting covers the full voucher amount."}
              </p>
            </div>

            {/* Payment Method Tiles (Emerald-only, text-based) */}
            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-2">
                {isRtl ? "ادائیگی کا طریقہ" : "Payment Method"}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["JAZZCASH", "EASYPAISA", "BANK_TRANSFER", "CASH"] as PaymentMethod[]).map(
                  (m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`min-h-[48px] px-3 rounded-2xl border text-xs font-bold transition-colors cursor-pointer ${
                        method === m
                          ? "bg-[#059669] border-[#059669] text-white"
                          : "bg-[#F6FAF8] border-emerald-100 text-[#052E2B] hover:bg-[#ECFDF5]"
                      }`}
                    >
                      {humanizePaymentMethod(m, isRtl)}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* School Account Info with Copy Buttons */}
            {method !== "CASH" && school && (
              <div className="p-3.5 rounded-2xl bg-[#F6FAF8] border border-emerald-100 space-y-2 text-xs">
                <p className="font-bold text-[#052E2B]">
                  {isRtl ? "اسکول اکاؤنٹ کی تفصیل:" : "School Account Details:"}
                </p>
                {method === "BANK_TRANSFER" && (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-[#052E2B] truncate">{school.bank_name}</p>
                      <p className="text-[#5B6B66] truncate">{school.bank_account_title}</p>
                      <p className="font-mono font-bold text-[#052E2B]" dir="ltr">
                        {school.bank_account_number}
                      </p>
                    </div>
                    {school.bank_account_number && (
                      <button
                        type="button"
                        onClick={() => copyText(school.bank_account_number!, "bank")}
                        className="px-3 py-2 min-h-[44px] rounded-full bg-white border border-emerald-200 text-xs font-bold text-[#059669] inline-flex items-center gap-1 flex-shrink-0 cursor-pointer"
                      >
                        {copiedKey === "bank" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === "bank" ? "Copied" : "Copy"}</span>
                      </button>
                    )}
                  </div>
                )}
                {(method === "JAZZCASH" || method === "EASYPAISA") && (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-[#052E2B]">
                        {method === "JAZZCASH" ? school.jazzcash_title : school.easypaisa_title}
                      </p>
                      <p className="font-mono font-bold text-[#052E2B]" dir="ltr">
                        {method === "JAZZCASH" ? school.jazzcash_number : school.easypaisa_number}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          (method === "JAZZCASH"
                            ? school.jazzcash_number
                            : school.easypaisa_number) || "",
                          "wallet"
                        )
                      }
                      className="px-3 py-2 min-h-[44px] rounded-full bg-white border border-emerald-200 text-xs font-bold text-[#059669] inline-flex items-center gap-1 flex-shrink-0 cursor-pointer"
                    >
                      {copiedKey === "wallet" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === "wallet" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Required Sender Details & Reference */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1">
                  {isRtl ? "بھیجنے والے کا نام *" : "Sender Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#052E2B] mb-1">
                  {isRtl ? "بھیجنے والے کا نمبر" : "Sender Number"}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {method === "CASH"
                  ? isRtl
                    ? "رسید / کاؤنٹر نوٹ (اختیاری)"
                    : "Office Receipt # (Optional)"
                  : isRtl
                  ? "ٹرانزیکشن آئی ڈی / ریفرنس *"
                  : "Transaction ID / Reference *"}
              </label>
              <input
                type="text"
                required={method !== "CASH"}
                dir="ltr"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder={method === "CASH" ? "Optional" : "e.g., JC-8841920"}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#052E2B] mb-1">
                {isRtl ? "اضافی نوٹ (اختیاری)" : "Note (Optional)"}
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-emerald-200 focus:border-[#059669] focus:outline-none text-sm"
              />
            </div>

            {/* Receipt Screenshot Upload — Honest Coming Soon */}
            <div>
              <button
                type="button"
                onClick={() => setUploadNotice((p) => !p)}
                className="w-full px-4 py-2.5 min-h-[48px] rounded-2xl bg-[#F6FAF8] border border-dashed border-emerald-200 text-xs font-bold text-[#5B6B66] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#059669]" />
                <span>
                  {isRtl ? "اسکرین شاٹ اپلوڈ (جلد دستیاب)" : "Receipt Screenshot Upload (Coming soon)"}
                </span>
              </button>
              {uploadNotice && (
                <div className="mt-2 p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-700 flex-shrink-0" />
                  <span>
                    {isRtl
                      ? "اسکرین شاٹ اپلوڈ ابھی دستیاب نہیں — تصدیق کے لیے اوپر ٹرانزیکشن آئی ڈی درج کریں۔"
                      : "Screenshot upload is coming soon — please enter your Transaction ID above."}
                  </span>
                </div>
              )}
            </div>

            {formError && (
              <p className="text-xs font-bold text-rose-700">{formError}</p>
            )}

            {/* Sticky Bottom Submit Footer for 360px Phones */}
            <div className="sticky bottom-0 bg-white pt-3 pb-1 border-t border-emerald-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayModalRecord(null)}
                className="px-5 py-2.5 min-h-[48px] rounded-full border border-emerald-200 text-sm font-bold text-[#052E2B] cursor-pointer"
              >
                {isRtl ? "منسوخ" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 min-h-[48px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-extrabold cursor-pointer"
              >
                {isRtl ? "تصدیق کے لیے جمع کریں" : "Submit for Review"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>
    </div>
  );
}
