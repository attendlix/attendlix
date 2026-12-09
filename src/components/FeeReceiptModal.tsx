"use client";

import React, { useState } from "react";
import { FeeRecord, School } from "@/lib/types";
import {
  Printer,
  X,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Calendar,
  CreditCard,
  Phone,
  MapPin,
  Scissors,
  Check,
  ShieldCheck,
} from "lucide-react";

interface FeeReceiptModalProps {
  record: FeeRecord | null;
  school: School | null;
  onClose: () => void;
  isRtl?: boolean;
}

export function FeeReceiptModal({
  record,
  school,
  onClose,
  isRtl = false,
}: FeeReceiptModalProps) {
  const [activeSlipView, setActiveSlipView] = useState<"BOTH" | "STUDENT" | "SCHOOL">("BOTH");

  if (!record) return null;

  const isPaid = record.status === "PAID";
  const formattedAmount = (record.amount || 0).toLocaleString();
  const receiptRef = `${isPaid ? "REC" : "VCH"}-${record.year}-${record.month.substring(0, 3).toUpperCase()}-${
    record.roll_no ? String(record.roll_no).padStart(3, "0") : record.id.slice(-4).toUpperCase()
  }`;

  const generatedDate = new Date().toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const dueDate = `10 ${record.month} ${record.year}`;

  const handlePrint = () => {
    window.print();
  };

  // Helper to render an individual slip copy
  const renderSlipCopy = (copyType: "SCHOOL" | "STUDENT") => {
    const isSchoolCopy = copyType === "SCHOOL";
    const copyLabel = isSchoolCopy ? "School / Office Copy" : "Student / Parent Copy";
    const copyLabelUrdu = isSchoolCopy ? "اسکول / دفتری ریکارڈ" : "طالب علم / سرپرست کاپی";

    return (
      <div className="bg-white rounded-xl border border-slate-300 p-4 sm:p-5 text-slate-800 text-xs space-y-3 relative overflow-hidden print:border-slate-800 print:p-4 print:text-[11px] print:shadow-none">
        {/* Subtle Watermark for Authenticity */}
        <div className="absolute right-2 bottom-2 select-none pointer-events-none opacity-[0.04] text-slate-900 font-extrabold text-7xl font-sans tracking-widest uppercase">
          {school?.name?.substring(0, 8) || "ATTENDLIX"}
        </div>

        {/* Copy Badge Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 print:pb-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider break-words ${
                isSchoolCopy
                  ? "bg-slate-100 text-slate-700 border border-slate-300"
                  : "bg-emerald-50 text-emerald-800 border border-emerald-300"
              }`}
            >
              {copyLabel} • {copyLabelUrdu}
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-500 font-semibold">
            REF: <strong className="text-slate-900">{receiptRef}</strong>
          </div>
        </div>

        {/* School Header Branding */}
        <div className="flex items-start justify-between gap-3 pt-0.5">
          <div className="space-y-0.5 min-w-0">
            <h3 className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight leading-tight">
              {school?.name || "Attendlix Partner School"}
            </h3>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                {school?.city || "Pakistan"} {school?.address ? `• ${school.address}` : ""}
              </span>
              {school?.phone && (
                <span className="flex items-center gap-1 font-mono" dir="ltr">
                  <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                  {school.phone}
                </span>
              )}
            </div>
          </div>

          <div className="text-end shrink-0">
            <div
              className={`inline-block px-2.5 py-1 rounded-lg border font-extrabold text-center uppercase tracking-wide text-[10px] ${
                isPaid
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-amber-50 text-amber-800 border-amber-300"
              }`}
            >
              <div>{isPaid ? "PAID RECEIPT" : "FEE CHALLAN"}</div>
              <div className="text-[9px] font-normal">{isPaid ? "فیس وصولی رسید" : "چالان واؤچر"}</div>
            </div>
          </div>
        </div>

        {/* Student & Challan Meta Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 print:bg-slate-50 print:border-slate-300">
          <div>
            <span className="block text-[10px] uppercase text-slate-500 font-bold">Student Name</span>
            <span className="font-extrabold text-slate-900 text-xs sm:text-sm truncate block">
              {record.student_name || "Student"}
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase text-slate-500 font-bold">Roll / Admission #</span>
            <span className="font-bold text-slate-800 text-xs block">
              {record.roll_no ? `Roll #${record.roll_no}` : record.student_id || "N/A"}
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase text-slate-500 font-bold">Class & Section</span>
            <span className="font-bold text-slate-800 text-xs block">
              {record.class_name || "Grade"} {record.section ? `(${record.section})` : ""}
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase text-slate-500 font-bold">Fee Month / Year</span>
            <span className="font-extrabold text-slate-900 text-xs block">
              {record.month} {record.year}
            </span>
          </div>
        </div>

        {/* Fee Line Items Table */}
        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-start text-[11px]">
            <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th className="py-1.5 px-3">Description / تفصیل</th>
                <th className="py-1.5 px-3 text-end">Amount (PKR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-1.5 px-3 font-medium text-slate-700">
                  Tuition Fee ({record.month} {record.year})
                </td>
                <td className="py-1.5 px-3 text-end font-mono font-semibold text-slate-800 whitespace-nowrap">
                  Rs. {formattedAmount}
                </td>
              </tr>
              {!isPaid && school?.late_fee_amount && (
                <tr className="text-slate-500">
                  <td className="py-1.5 px-3">Late Surcharge (After Due Date)</td>
                  <td className="py-1.5 px-3 text-end font-mono whitespace-nowrap">
                    Rs. {(school.late_fee_amount || 0).toLocaleString()}
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-slate-50/80 border-t border-slate-200 font-bold">
              <tr>
                <td className="py-2 px-3 text-slate-900 text-xs">
                  Net Payable Amount / کل قابل ادا رقم:
                </td>
                <td className="py-2 px-3 text-end text-emerald-800 font-extrabold text-sm sm:text-base font-mono whitespace-nowrap">
                  PKR {formattedAmount}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Status Specific Section: Paid Stamp vs. Payment Channels */}
        {isPaid ? (
          <div className="p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
              <div>
                <div className="font-extrabold text-emerald-900 text-xs flex items-center gap-1.5">
                  <span>PAYMENT RECEIVED & VERIFIED</span>
                  <span className="text-[10px] font-normal text-emerald-700">(وصول شدہ)</span>
                </div>
                <div className="text-[11px] text-emerald-800">
                  Paid on:{" "}
                  <strong>
                    {record.paid_at
                      ? new Date(record.paid_at).toLocaleDateString("en-PK", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : generatedDate}
                  </strong>{" "}
                  via <strong>{record.payment_method || "CASH"}</strong>
                </div>
              </div>
            </div>
            {record.transaction_id && (
              <div className="text-end text-[10px] font-mono bg-white px-2.5 py-1 rounded border border-emerald-200 text-emerald-900 font-bold shrink-0">
                TID: {record.transaction_id}
              </div>
            )}
          </div>
        ) : (
          <div className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200 space-y-1.5">
            {record.status === "PENDING_VERIFICATION" && (
              <div className="px-2 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-bold flex flex-wrap items-center justify-between gap-1">
                <span>AWAITING PRINCIPAL VERIFICATION {record.submitted_reference ? `• Ref: ${record.submitted_reference}` : ""}</span>
                <span>پرنسپل کی تصدیق زیر التواء ہے</span>
              </div>
            )}
            {record.status === "REJECTED" && (
              <div className="px-2 py-1 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold">
                VERIFICATION NOT APPROVED{record.rejection_reason ? `: ${record.rejection_reason}` : ""}
              </div>
            )}
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-amber-900 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-amber-700" />
                <span>Due Date: {dueDate}</span>
              </span>
              <span className="text-[10px] text-amber-800 font-medium">
                مقررہ تاریخ سے پہلے ادا کریں
              </span>
            </div>

            {/* School Bank / JazzCash / Easypaisa payment info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] pt-1 border-t border-amber-200/60">
              <div className="space-y-0.5">
                <span className="font-bold text-slate-700">Bank Account / IBAN:</span>
                <div className="text-slate-600 font-mono">
                  {school?.bank_name ? `${school.bank_name} • ` : ""}
                  {school?.bank_account_number || "Contact school counter for IBAN"}
                </div>
                {school?.bank_account_title && (
                  <div className="text-[9px] text-slate-500">Title: {school.bank_account_title}</div>
                )}
              </div>

              <div className="space-y-0.5">
                <span className="font-bold text-slate-700">JazzCash / Easypaisa:</span>
                <div className="text-slate-600 font-mono" dir="ltr">
                  {school?.jazzcash_number || school?.easypaisa_number || school?.phone || "Contact school counter"}
                </div>
                <div className="text-[9px] text-slate-500">
                  Title: {school?.jazzcash_title || school?.easypaisa_title || school?.name}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer / Signatures */}
        <div className="pt-3 border-t border-slate-200 grid grid-cols-3 text-center text-[10px] text-slate-500 gap-2 print:pt-4">
          <div>
            <div className="border-b border-slate-300 pb-4 mb-1"></div>
            <span>Prepared By / کمپیوٹر اندراج</span>
          </div>
          <div>
            <div className="border-b border-slate-300 pb-4 mb-1"></div>
            <span>Cashier / Stamp مہر و دستخط</span>
          </div>
          <div>
            <div className="border-b border-slate-300 pb-4 mb-1"></div>
            <span>Principal / Administration</span>
          </div>
        </div>

        {/* System Footnote */}
        <div className="text-center text-[9px] text-slate-400 pt-1 font-mono flex items-center justify-center gap-1">
          <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
          <span>Attendlix Verified Document • Generated on {generatedDate}</span>
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 print:p-0 print:bg-white print:static print:overflow-visible print:z-auto"
    >
      <div className="relative w-full max-w-3xl bg-slate-50 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:shadow-none print:border-none print:w-full print:bg-white print:rounded-none">
        {/* Modal Top Header (Hidden on Print) */}
        <div className="p-3.5 sm:px-6 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0 print:hidden">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0">
                <Printer className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-extrabold text-slate-900 text-sm sm:text-base leading-tight truncate">
                  {isPaid
                    ? isRtl
                      ? "فیس رسید پرنٹ کریں"
                      : "Print Fee Receipt"
                    : isRtl
                    ? "فیس چالان پرنٹ کریں"
                    : "Print Fee Challan / Slip"}
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {isPaid
                    ? isRtl
                      ? "ریکارڈ کے لیے سرکاری ادائیگی رسید"
                      : "Official payment slip for records & tax"
                    : isRtl
                    ? "اسکول اور والدین کی کاپی"
                    : "Dual-copy bank & parent fee voucher"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="sm:hidden min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer flex-shrink-0"
              title={isRtl ? "بند کریں" : "Close modal"}
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
            {/* View filter for mobile & desktop convenience */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setActiveSlipView("BOTH")}
                className={`px-2.5 py-1.5 min-h-[36px] rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  activeSlipView === "BOTH" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
                }`}
              >
                {isRtl ? "دونوں کاپیاں" : "Both"}
              </button>
              <button
                type="button"
                onClick={() => setActiveSlipView("STUDENT")}
                className={`px-2.5 py-1.5 min-h-[36px] rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  activeSlipView === "STUDENT" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
                }`}
              >
                {isRtl ? "طالب علم" : "Student"}
              </button>
              <button
                type="button"
                onClick={() => setActiveSlipView("SCHOOL")}
                className={`px-2.5 py-1.5 min-h-[36px] rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  activeSlipView === "SCHOOL" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
                }`}
              >
                {isRtl ? "اسکول" : "School"}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2 rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-all cursor-pointer min-h-[44px]"
              >
                <Printer className="w-4 h-4" />
                <span>{isRtl ? "پرنٹ / PDF محفوظ کریں" : "Print / Save PDF"}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="hidden sm:flex min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 items-center justify-center transition-all cursor-pointer"
                title={isRtl ? "بند کریں" : "Close modal"}
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Modal Scrollable Content: Printable Slip Area */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 print:p-0 print:overflow-visible print:space-y-4">
          {/* School Copy */}
          {(activeSlipView === "BOTH" || activeSlipView === "SCHOOL") && renderSlipCopy("SCHOOL")}

          {/* Perforated Cut-Line between Copies (Only shown when both are displayed) */}
          {(activeSlipView === "BOTH" || typeof window === "undefined") && (
            <div className="relative py-1 flex items-center justify-center print:py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t-2 border-dashed border-slate-300 print:border-slate-800"></div>
              </div>
              <div className="relative px-3 bg-slate-50 text-slate-400 font-mono text-[10px] flex items-center gap-1.5 print:bg-white print:text-slate-600">
                <Scissors className="w-3 h-3 rotate-90" />
                <span>Cut Here • یہاں سے علیحدہ کریں (School Copy Above, Student Copy Below)</span>
              </div>
            </div>
          )}

          {/* Student / Parent Copy */}
          {(activeSlipView === "BOTH" || activeSlipView === "STUDENT") && renderSlipCopy("STUDENT")}
        </div>

        {/* Modal Bottom Actions Bar (Hidden on Print) */}
        <div className="p-3 sm:px-6 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="text-[11px] text-slate-500">
            {isRtl ? (
              <span>مشورہ: موبائل پر پرنٹ پریویو میں <strong>Save as PDF</strong> منتخب کریں۔</span>
            ) : (
              <span>Tip: In Chrome / Android print preview, choose <strong>Save as PDF</strong> or select your local printer.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              {isRtl ? "بند کریں" : "Close"}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isRtl ? "سلپ پرنٹ کریں" : "Print Slip"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
export default FeeReceiptModal;
