"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  KeyRound,
  UserCheck,
  Building2,
  Users,
  Receipt,
  Smartphone,
  Shield,
  Eye,
  EyeOff,
} from "lucide-react";
import { loginUser, logout } from "@/lib/store";
import { LanguageToggle, useLanguage } from "@/context/LanguageContext";

const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function LoginPage() {
  const router = useRouter();
  const { isRtl } = useLanguage();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performRoleRedirect = (user: { role?: string; identifier?: string; email?: string }) => {
    const role = (user.role || "").toUpperCase();
    const cleanId = (user.identifier || user.email || "").trim().toLowerCase();

    // 1. SUPER_ADMIN → /dashboard/super-admin
    if (
      role === "SUPER_ADMIN" ||
      role === "SUPERADMIN" ||
      cleanId === "superadmin@attendlix.com"
    ) {
      router.push("/dashboard/super-admin");
      return;
    }

    // 2. PRINCIPAL / ACCOUNTANT → /dashboard/principal
    if (role === "PRINCIPAL" || role === "ACCOUNTANT") {
      router.push("/dashboard/principal");
      return;
    }

    // 3. TEACHER → /dashboard/teacher
    if (role === "TEACHER") {
      router.push("/dashboard/teacher");
      return;
    }

    // 4. STUDENT / PARENT → /dashboard/student
    if (
      role === "STUDENT_PARENT" ||
      role === "STUDENT" ||
      role === "PARENT"
    ) {
      router.push("/dashboard/student");
      return;
    }

    // Default fallback
    router.push("/dashboard/principal");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    logout();

    try {
      const res = await loginUser(identifier, password);
      if (res.success && res.user) {
        performRoleRedirect(res.user);
      } else {
        setError(res.error || "Invalid login credentials. Please check your identifier and password.");
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred during login.");
    } finally {
      setLoading(false);
    }
  };

  // Quick fill & 1-click login helper
  const handleQuickDemoLogin = async (roleId: string, rolePass: string) => {
    setIdentifier(roleId);
    setPassword(rolePass);
    setError(null);
    setLoading(true);

    logout();

    try {
      const res = await loginUser(roleId, rolePass);
      if (res.success && res.user) {
        performRoleRedirect(res.user);
      } else {
        setError(res.error || "Failed to log in with demo account.");
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred during demo login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] overflow-x-hidden flex flex-col justify-center py-6 sm:py-12 px-3 sm:px-6 lg:px-8 font-sans selection:bg-emerald-100 selection:text-emerald-900 relative">
      {/* Top Header with Brand & Language Toggle */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between gap-2 pb-3">
        <Link href="/" className="inline-flex items-center gap-2 group min-h-[44px]">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-2xs">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">
            Attendlix<span className="text-emerald-600">.</span>
          </span>
        </Link>
        <LanguageToggle />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2 pt-1">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {isRtl ? "یونیفائیڈ اسکول لاگ ان" : "Unified School Login"}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          {isRtl
            ? "پرنسپل، اساتذہ، اکاؤنٹنٹ اور والدین کے لیے ایک محفوظ پورٹل۔"
            : "One portal for Principals, Teachers, Accountants, and Parents."}
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-1 sm:px-0">
        <div className="bg-white py-6 sm:py-8 px-4 sm:px-10 shadow-sm rounded-2xl border border-slate-200/80 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isRtl ? "شناختی ID (ای میل، فون، یا ID)" : "Identifier (Email, Phone, or ID)"}
              </label>
              <input
                type="text"
                required
                placeholder="e.g. principal@beacon.edu.pk or TCH-101"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600 min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isRtl ? "پاس ورڈ" : "Password"}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder={isRtl ? "اپنا پاس ورڈ درج کریں" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pe-12 ps-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600 min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? (isRtl ? "پاس ورڈ چھپائیں" : "Hide password") : (isRtl ? "پاس ورڈ دکھائیں" : "Show password")}
                  className="absolute inset-y-0 end-0 z-10 px-3 flex items-center justify-center text-slate-500 hover:text-slate-800 min-h-[44px] min-w-[44px] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 min-h-[44px] cursor-pointer"
            >
              {loading ? (
                <span>{isRtl ? "تصدیق ہو رہی ہے..." : "Authenticating..."}</span>
              ) : (
                <>
                  <span>{isRtl ? "اسکول پورٹل میں لاگ ان کریں" : "Sign In to School Portal"}</span>
                  <ArrowRight className="w-4 h-4 text-emerald-400 rtl:rotate-180" />
                </>
              )}
            </button>
          </form>

          {/* Quick 1-Click Demo Accounts Selector (Explicit Demo Mode Only) */}
          {IS_DEMO_MODE && (
            <div className="pt-4 border-t border-slate-200/80 space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
              {isRtl ? "فوری 1-کلک ڈیمو لاگ ان" : "Quick 1-Click Demo Logins"}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin("superadmin@attendlix.com", "admin")}
                className="col-span-1 sm:col-span-2 p-2.5 rounded-xl border border-slate-900 bg-slate-900 text-white hover:bg-slate-800 text-start transition-all flex flex-wrap items-center justify-between gap-1.5 min-h-[44px] cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-bold min-w-0">
                  <Shield className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span>{isRtl ? "سپر ایڈمن" : "Super Admin (Me)"}</span>
                </div>
                <span className="text-[10px] text-emerald-400 font-mono truncate max-w-full" dir="ltr">
                  superadmin@attendlix.com
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin("principal@beacon.edu.pk", "admin")}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 bg-slate-50 hover:bg-emerald-50/50 text-start transition-all min-h-[44px] cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Building2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>{isRtl ? "پرنسپل" : "Principal"}</span>
                </div>
                <div className="text-[10px] text-slate-500 truncate" dir="ltr">principal@beacon...</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin("TCH-101", "pass-teacher")}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 bg-slate-50 hover:bg-emerald-50/50 text-start transition-all min-h-[44px] cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Users className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                  <span>{isRtl ? "استاد" : "Teacher"}</span>
                </div>
                <div className="text-[10px] text-slate-500" dir="ltr">ID: TCH-101</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin("ACC-201", "pass-accounts")}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 bg-slate-50 hover:bg-emerald-50/50 text-start transition-all min-h-[44px] cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Receipt className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>{isRtl ? "اکاؤنٹنٹ" : "Accountant"}</span>
                </div>
                <div className="text-[10px] text-slate-500" dir="ltr">ID: ACC-201</div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin("STD-2026-001", "pass-parent")}
                className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 bg-slate-50 hover:bg-emerald-50/50 text-start transition-all min-h-[44px] cursor-pointer"
              >
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <Smartphone className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
                  <span>{isRtl ? "والدین / طالب علم" : "Parent"}</span>
                </div>
                <div className="text-[10px] text-slate-500" dir="ltr">ID: STD-2026-001</div>
              </button>
            </div>
          </div>
          )}

          <div className="pt-2 text-center text-xs text-slate-600">
            {isRtl ? "اسکول کے مالک ہیں؟" : "School owner?"}{" "}
            <Link
              href="/register"
              className="inline-flex items-center min-h-[44px] px-1 font-semibold text-emerald-600 hover:text-emerald-700 underline"
            >
              {isRtl ? "نیا اسکول رجسٹر کریں" : "Register New School Tenant"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
