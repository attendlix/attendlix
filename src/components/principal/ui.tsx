"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Check, Undo2, AlertTriangle, X, Inbox } from "lucide-react";

export type PrincipalTabKey =
  | "overview"
  | "staff-attendance"
  | "timetable"
  | "students"
  | "staff"
  | "classes"
  | "fees"
  | "announcements"
  | "settings"
  | "profile";

export const TAB_TO_SLUG: Record<PrincipalTabKey, string> = {
  overview: "today",
  "staff-attendance": "staff-attendance",
  timetable: "timetable",
  students: "students",
  staff: "staff",
  classes: "classes",
  fees: "fees",
  announcements: "announcements",
  settings: "school-settings",
  profile: "my-profile",
};

export const SLUG_TO_TAB: Record<string, PrincipalTabKey> = {
  "": "overview",
  today: "overview",
  overview: "overview",
  "staff-attendance": "staff-attendance",
  timetable: "timetable",
  students: "students",
  staff: "staff",
  classes: "classes",
  fees: "fees",
  announcements: "announcements",
  "school-settings": "settings",
  settings: "settings",
  "my-profile": "profile",
  profile: "profile",
};

export const EMERALD_EASE = [0.22, 1, 0.36, 1] as const;

export function Reveal({
  children,
  index = 0,
  className = "",
}: {
  children: React.ReactNode;
  index?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [isLowSpecOrMobile, setIsLowSpecOrMobile] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsLowSpecOrMobile(window.innerWidth < 768);
    }
  }, []);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: isLowSpecOrMobile ? 8 : 16,
        filter: isLowSpecOrMobile ? "none" : "blur(6px)",
      }}
      animate={{
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
      }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.04, 0.24),
        ease: EMERALD_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    const start = 0;
    const duration = 280;
    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (value - start) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReduced]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString("en-US");

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export interface SlidingTabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className = "",
}: {
  options: SlidingTabOption<T>[];
  value: T;
  onChange: (val: T) => void;
  layoutId: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-emerald-50/90 border border-emerald-100 ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              isActive
                ? "text-white"
                : "text-[#052E2B]/75 hover:text-[#052E2B]"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 450, damping: 36 }
                }
                className="absolute inset-0 rounded-full bg-[#059669] shadow-sm -z-10"
              />
            )}
            <span>{opt.label}</span>
            {typeof opt.count === "number" && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-white text-[#052E2B] border border-emerald-100"
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SectionCard({
  children,
  className = "",
  padding = "p-5 sm:p-6",
}: {
  children: React.ReactNode;
  className?: string;
  padding?: string;
}) {
  return (
    <div
      className={`rounded-3xl bg-white border border-emerald-100/90 shadow-[0_10px_30px_-10px_rgba(5,46,43,0.06)] ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function Eyebrow({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`text-xs font-bold uppercase tracking-[0.08em] text-[#059669] ${className}`}
    >
      {children}
    </p>
  );
}

export function ModalShell({
  open,
  onClose,
  title,
  eyebrow,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#052E2B]/45 backdrop-blur-xs"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22, ease: EMERALD_EASE }}
            className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-emerald-100 shadow-2xl p-5 sm:p-7 text-[#052E2B]`}
          >
            <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-emerald-100/80">
              <div>
                {eyebrow && <Eyebrow className="mb-1">{eyebrow}</Eyebrow>}
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#052E2B]">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="min-h-[44px] min-w-[44px] rounded-full bg-emerald-50 text-[#052E2B] hover:bg-emerald-100 flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export interface ToastState {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDismiss, toast.onUndo ? 6000 : 3800);
    return () => clearTimeout(t);
  }, [toast, onDismiss]);

  return (
    <AnimatePresence>
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-3 z-[60] flex justify-center pointer-events-none">
          <motion.div
            key={toast.id}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: EMERALD_EASE }}
            className="pointer-events-auto max-w-full"
          >
            <div className="flex items-center gap-2.5 px-3.5 sm:px-4 py-2.5 min-h-[44px] rounded-full bg-[#052E2B] text-white shadow-xl border border-emerald-700/60 text-xs sm:text-sm font-medium max-w-full">
              <span className="w-6 h-6 rounded-full bg-[#10B981]/20 text-[#10B981] flex items-center justify-center flex-shrink-0">
                <Check className="w-3.5 h-3.5" />
              </span>
              <span className="truncate min-w-0">{toast.message}</span>
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onUndo?.();
                    onDismiss();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 min-h-[34px] rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold transition-colors cursor-pointer flex-shrink-0"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>{toast.undoLabel || "Undo"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="p-1 text-emerald-200/70 hover:text-white cursor-pointer flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = "emerald",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: "emerald" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ModalShell open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <div className="space-y-5">
        <div
          className={`flex items-start gap-3 p-4 rounded-2xl border ${
            tone === "danger"
              ? "bg-rose-50/70 border-rose-200 text-rose-900"
              : "bg-emerald-50/70 border-emerald-200 text-[#052E2B]"
          }`}
        >
          <AlertTriangle
            className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
              tone === "danger" ? "text-rose-600" : "text-[#059669]"
            }`}
          />
          <p className="text-sm leading-relaxed">{message}</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 min-h-[44px] rounded-full border border-emerald-200 bg-white hover:bg-emerald-50 text-[#052E2B] text-sm font-semibold transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-5 py-2.5 min-h-[44px] rounded-full text-sm font-bold text-white transition-colors cursor-pointer ${
              tone === "danger"
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-[#059669] hover:bg-[#047857]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center justify-center rounded-3xl border border-dashed border-emerald-200 bg-[#F6FAF8]/70">
      <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] border border-emerald-200 text-[#059669] flex items-center justify-center mb-3">
        {icon || <Inbox className="w-6 h-6" />}
      </div>
      <h4 className="text-base font-bold text-[#052E2B] mb-1">{title}</h4>
      <p className="text-sm text-[#5B6B66] max-w-md mb-4 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-5 py-2.5 min-h-[44px] rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-20 rounded-3xl bg-white border border-emerald-100 p-4 flex items-center gap-4 animate-pulse"
        >
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-1/3 rounded-full bg-emerald-100/80" />
            <div className="h-3 w-1/2 rounded-full bg-emerald-50" />
          </div>
          <div className="h-8 w-20 rounded-full bg-emerald-50" />
        </div>
      ))}
    </div>
  );
}

export function SuccessCheck({ show }: { show: boolean }) {
  const prefersReduced = useReducedMotion();
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.22, ease: EMERALD_EASE }}
          className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#ECFDF5] text-[#059669] border border-emerald-200"
        >
          <Check className="w-3.5 h-3.5" />
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** Fixes "Assalam-o-Alaikum, Dr.!" -> "Assalam-o-Alaikum, Dr. Farooq" */
export function formatPrincipalGreeting(
  rawName: string | undefined | null,
  isRtl: boolean
): string {
  const cleaned = (rawName || "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return isRtl ? "السلام علیکم، پرنسپل صاحب" : "Assalam-o-Alaikum, Principal";
  }

  const tokens = cleaned.split(" ");
  const honorifics = new Set([
    "dr.",
    "dr",
    "mr.",
    "mr",
    "mrs.",
    "mrs",
    "ms.",
    "ms",
    "prof.",
    "prof",
    "brig.",
    "brig",
    "(r)",
  ]);

  let titleEndIdx = 0;
  while (titleEndIdx < tokens.length && honorifics.has(tokens[titleEndIdx].toLowerCase())) {
    titleEndIdx += 1;
  }

  const displayName =
    titleEndIdx > 0 && tokens.length > titleEndIdx
      ? `${tokens[0]} ${tokens[tokens.length - 1]}`
      : cleaned;

  return isRtl ? `السلام علیکم، ${displayName}` : `Assalam-o-Alaikum, ${displayName}`;
}

export function getInitials(rawName: string | undefined | null): string {
  const cleaned = (rawName || "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "PR";

  const skip = new Set(["dr.", "dr", "mr.", "mr", "mrs.", "mrs", "ms.", "ms", "prof.", "prof", "brig."]);
  const words = cleaned.split(" ").filter((w) => w && !skip.has(w.toLowerCase()));
  const source = words.length > 0 ? words : cleaned.split(" ");
  if (source.length === 1) return source[0].slice(0, 2).toUpperCase();
  return `${source[0][0] || ""}${source[source.length - 1][0] || ""}`.toUpperCase();
}

export function humanizeStatus(status: string, isRtl: boolean): string {
  const mapEn: Record<string, string> = {
    PRESENT: "Present",
    ABSENT: "Absent",
    LATE: "Late",
    ON_LEAVE: "On leave",
    LEAVE: "On leave",
    UNMARKED: "Not marked",
    PAID: "Paid",
    UNPAID: "Unpaid",
    PENDING_VERIFICATION: "Pending approval",
    REJECTED: "Rejected",
    ACTIVE: "Active",
    INACTIVE: "Inactive",
    SUSPENDED: "Suspended",
    URGENT: "Urgent alert",
    IMPORTANT: "Important",
    NORMAL: "Notice",
    ALL: "Everyone",
    PARENTS: "Parents",
    TEACHERS: "Staff",
    STAFF: "Staff",
  };

  const mapUr: Record<string, string> = {
    PRESENT: "حاضر",
    ABSENT: "غیر حاضر",
    LATE: "تاخیر",
    ON_LEAVE: "رخصت پر",
    LEAVE: "رخصت پر",
    UNMARKED: "غیر نشان زدہ",
    PAID: "ادا شدہ",
    UNPAID: "واجب الادا",
    PENDING_VERIFICATION: "منظوری باقی",
    REJECTED: "مسترد",
    ACTIVE: "فعال",
    INACTIVE: "غیر فعال",
    SUSPENDED: "معطل",
    URGENT: "فوری الرٹ",
    IMPORTANT: "اہم",
    NORMAL: "اطلاع",
    ALL: "سب",
    PARENTS: "والدین",
    TEACHERS: "اسٹاف",
    STAFF: "اسٹاف",
  };

  const key = (status || "").toUpperCase();
  if (isRtl) return mapUr[key] || status;
  return mapEn[key] || status;
}

export function humanizeMethod(method: string | undefined | null, isRtl: boolean): string {
  if (!method) return isRtl ? "نقد" : "Cash";
  const key = method.toUpperCase();
  const mapEn: Record<string, string> = {
    CASH: "Cash",
    BANK_TRANSFER: "Bank transfer",
    EASYPAISA: "Easypaisa",
    JAZZCASH: "JazzCash",
    ONLINE: "Online transfer",
  };
  const mapUr: Record<string, string> = {
    CASH: "نقد",
    BANK_TRANSFER: "بینک ٹرانسفر",
    EASYPAISA: "ایزی پیسہ",
    JAZZCASH: "جاز کیش",
    ONLINE: "آن لائن ٹرانسفر",
  };
  return isRtl ? mapUr[key] || method : mapEn[key] || method;
}

export function getGradeOrderScore(className: string): number {
  const lower = (className || "").toLowerCase();
  if (lower.includes("play") || lower.includes("pg")) return 1;
  if (lower.includes("nursery")) return 2;
  if (lower.includes("prep") || lower.includes("kg")) return 3;
  if (lower.includes("matric")) {
    const partMatch = lower.match(/\d+/);
    return 20 + (partMatch ? parseInt(partMatch[0], 10) : 0);
  }
  if (lower.includes("inter") || lower.includes("fsc") || lower.includes("ics")) return 25;
  const numMatch = lower.match(/\d+/);
  if (numMatch) return 10 + parseInt(numMatch[0], 10);
  return 99;
}

export function getMonSatWeekDates(weekOffset: number = 0): {
  dateStr: string;
  dayShort: string;
  dayShortUr: string;
  dayNum: string;
}[] {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 Sun .. 6 Sat
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMon + weekOffset * 7);

  const labelsEn = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const labelsUr = ["پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ"];

  return labelsEn.map((lbl, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return {
      dateStr: `${y}-${m}-${day}`,
      dayShort: lbl,
      dayShortUr: labelsUr[idx],
      dayNum: String(d.getDate()),
    };
  });
}

export function getMonthIndex(monthName: string): number {
  const months = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
  ];
  return months.indexOf((monthName || "").toLowerCase());
}

export function getFeeAgingBucket(
  month: string,
  year: number,
  refDate: Date = new Date()
): "CURRENT" | "DAYS_30" | "DAYS_60_PLUS" {
  const targetIdx = getMonthIndex(month);
  if (targetIdx === -1) return "CURRENT";
  const diffMonths = (refDate.getFullYear() - year) * 12 + (refDate.getMonth() - targetIdx);
  if (diffMonths <= 0) return "CURRENT";
  if (diffMonths === 1) return "DAYS_30";
  return "DAYS_60_PLUS";
}

export function formatPKR(amount: number): string {
  return `PKR ${(Number(amount) || 0).toLocaleString("en-US")}`;
}
