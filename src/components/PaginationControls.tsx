"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationControlsProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  isRtl?: boolean;
  itemLabel?: string;
}

export default function PaginationControls({
  currentPage,
  totalItems,
  pageSize = 10,
  onPageChange,
  isRtl = false,
}: PaginationControlsProps) {
  if (totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalItems);

  // Build compact page number list (max 5 visible numeric pills)
  const getPageNumbers = (): (number | "...")[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | "...")[] = [1];
    if (safePage > 3) pages.push("...");
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    if (safePage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-white rounded-2xl border border-slate-200/90 shadow-2xs text-xs">
      <div className="text-slate-600 font-medium text-center sm:text-start">
        {isRtl ? (
          <span>
            دکھائے جا رہے ہیں <strong className="font-bold text-slate-900">{startIndex}–{endIndex}</strong> از{" "}
            <strong className="font-bold text-slate-900">{totalItems}</strong>
          </span>
        ) : (
          <span>
            Showing <strong className="font-bold text-slate-900">{startIndex}–{endIndex}</strong> of{" "}
            <strong className="font-bold text-slate-900">{totalItems}</strong>
          </span>
        )}
      </div>

      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold flex items-center gap-1 transition-all cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{isRtl ? "پچھلا" : "Previous"}</span>
        </button>

        {pageNumbers.map((pg, idx) =>
          pg === "..." ? (
            <span key={`dots-${idx}`} className="px-2 text-slate-400 font-bold select-none">
              …
            </span>
          ) : (
            <button
              key={pg}
              type="button"
              onClick={() => onPageChange(pg)}
              className={`min-w-[44px] min-h-[44px] px-3 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                safePage === pg
                  ? "bg-[#0B3B2E] text-white shadow-xs border border-[#0B3B2E]"
                  : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200"
              }`}
              aria-current={safePage === pg ? "page" : undefined}
            >
              {pg}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          className="px-3 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold flex items-center gap-1 transition-all cursor-pointer"
        >
          <span>{isRtl ? "اگلا" : "Next"}</span>
          <ChevronRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}
