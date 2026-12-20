"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  Building2,
  Users,
  CreditCard,
  Shield,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Play,
  Pause,
  Clock,
  Sparkles,
  DollarSign,
  TrendingUp,
  LogOut,
  ExternalLink,
  Phone,
  MessageSquare,
  Check,
  Globe,
  Landmark,
  Wallet,
  Settings,
  ChevronRight,
  SlidersHorizontal,
  Copy,
  RefreshCw,
  Key,
  ShieldCheck,
  UserCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import {
  getCurrentUser,
  getAllSchools,
  getPlatformStats,
  updateSchoolStatus,
  extendSchoolTrial,
  onboardManualSchool,
  updateSchoolPaymentDetails,
  updateSchoolBilling,
  getSchoolPrincipal,
  updatePrincipalCredentialsBySchool,
  generatePrincipalId,
  generateStrongPassword,
  hydrateAllSchoolsFromSupabase,
  logout,
} from "@/lib/store";
import { User, School } from "@/lib/types";
import { LanguageToggle, useLanguage } from "@/context/LanguageContext";
import { useNotifications } from "@/context/NotificationContext";
import DashboardShell, { DashboardNavItem } from "@/components/DashboardShell";
import UserSettingsTab from "@/components/UserSettingsTab";
import PaginationControls from "@/components/PaginationControls";
import { SparklineGreenWave, SparklineBluePulse, MiniBarChart, SparklineAmberWave } from "@/components/MiniCharts";
import { normalizePakistaniPhone } from "@/lib/whatsapp";

const ADMIN_PAGE_SIZE = 10;

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { t, isRtl } = useLanguage();
  const { notify } = useNotifications();

  const [activeTab, setActiveTab] = useState<"schools" | "stats" | "settings">("schools");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [schoolsList, setSchoolsList] = useState<School[]>([]);
  const [platformStats, setPlatformStats] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "TRIAL" | "SUSPENDED">("ALL");
  const [schoolsPage, setSchoolsPage] = useState(1);
  const [statsPage, setStatsPage] = useState(1);

  // Modal State
  const [showOnboardModal, setShowOnboardModal] = useState(false);
  const [onboardForm, setOnboardForm] = useState({
    name: "",
    principalName: "",
    city: "Lahore",
    phone: "",
    email: "",
    plan: "STANDARD" as "TRIAL" | "STANDARD" | "PREMIUM" | string,
    mrr_pkr: 35000,
    billing_note: "",
    principalId: "",
    principalPassword: "",
  });

  // Billing Modal State
  const [showBillingModal, setShowBillingModal] = useState(false);
  const [selectedBillingSchool, setSelectedBillingSchool] = useState<School | null>(null);
  const [billingForm, setBillingForm] = useState({
    mrr_pkr: 35000,
    plan: "STANDARD",
    status: "ACTIVE" as "ACTIVE" | "TRIAL" | "SUSPENDED",
    billing_note: "",
  });

  // Principal Credentials Summary Modal State
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    schoolName: string;
    schoolId: string;
    principalName: string;
    principalId: string;
    password: string;
    phone: string;
    mrr_pkr: number;
    plan: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Payment Details Modal State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentSchool, setSelectedPaymentSchool] = useState<School | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    bank_name: "",
    bank_account_title: "",
    bank_account_number: "",
    easypaisa_title: "",
    easypaisa_number: "",
    jazzcash_title: "",
    jazzcash_number: "",
  });

  // Principal Profile & Credentials Modal State (Super Admin Visibility)
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfileSchool, setSelectedProfileSchool] = useState<School | null>(null);
  const [selectedPrincipal, setSelectedPrincipal] = useState<User | null>(null);
  const [profilePasswordInput, setProfilePasswordInput] = useState("");
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [showOnboardPassword, setShowOnboardPassword] = useState(false);
  const [showCreatedPassword, setShowCreatedPassword] = useState(false);
  const [showOverridePassword, setShowOverridePassword] = useState(false);
  const [isUpdatingPrincipalPassword, setIsUpdatingPrincipalPassword] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const refreshAll = () => {
    const user = getCurrentUser();
    const isSuperAdmin =
      user &&
      ((user.role as string)?.toUpperCase() === "SUPER_ADMIN" ||
        user.identifier?.toLowerCase() === "superadmin@attendlix.com" ||
        user.email?.toLowerCase() === "superadmin@attendlix.com");

    if (!user || !isSuperAdmin) {
      router.push("/login");
      return;
    }
    user.role = "SUPER_ADMIN";
    setCurrentUser(user);

    const schools = getAllSchools();
    setSchoolsList(schools);
    setPlatformStats(getPlatformStats());
  };

  useEffect(() => {
    refreshAll();
    hydrateAllSchoolsFromSupabase().then((changed) => {
      if (changed) refreshAll();
    });

    const handleSync = () => refreshAll();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        hydrateAllSchoolsFromSupabase().then((changed) => {
          if (changed) refreshAll();
        });
      }
    };
    const handleFocus = () => {
      hydrateAllSchoolsFromSupabase().then((changed) => {
        if (changed) refreshAll();
      });
    };

    window.addEventListener("attendlix:schools-updated", handleSync);
    window.addEventListener("attendlix:hydrated", handleSync);
    window.addEventListener("storage", handleSync);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("attendlix:schools-updated", handleSync);
      window.removeEventListener("attendlix:hydrated", handleSync);
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const handleStatusChange = (schoolId: string, newStatus: "ACTIVE" | "TRIAL" | "SUSPENDED") => {
    updateSchoolStatus(schoolId, newStatus);
    setActionNotice(`✓ School tenant status updated to ${newStatus}.`);
    refreshAll();
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleExtendTrial = (schoolId: string) => {
    extendSchoolTrial(schoolId, 14);
    setActionNotice("✓ Trial extended by +14 days for school.");
    refreshAll();
    setTimeout(() => setActionNotice(null), 4000);
  };

  const openOnboardModal = () => {
    const initSchool = "";
    const initCity = "Lahore";
    setOnboardForm({
      name: initSchool,
      principalName: "",
      city: initCity,
      phone: "",
      email: "",
      plan: "STANDARD",
      mrr_pkr: 35000,
      billing_note: "",
      principalId: generatePrincipalId(initSchool, initCity),
      principalPassword: generateStrongPassword(),
    });
    setShowOnboardModal(true);
  };

  const handleOnboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onboardManualSchool(onboardForm);
    setShowOnboardModal(false);
    setOnboardForm({
      name: "",
      principalName: "",
      city: "Lahore",
      phone: "",
      email: "",
      plan: "STANDARD",
      mrr_pkr: 35000,
      billing_note: "",
      principalId: "",
      principalPassword: "",
    });
    setCreatedCredentials({
      schoolName: res.school.name,
      schoolId: res.school.id,
      principalName: res.principal.name,
      principalId: res.principal.identifier,
      password: res.tempPassword,
      phone: res.school.phone,
      mrr_pkr: res.school.mrr_pkr || 35000,
      plan: res.school.plan || "STANDARD",
    });
    setShowCredentialsModal(true);
    notify({
      title: "School Tenant Onboarded",
      title_ur: "نیا اسکول آن بورڈ کیا گیا",
      message: `Tenant "${res.school.name}" onboarded with Principal ID ${res.principal.identifier}.`,
      message_ur: `نیا اسکول کامیابی سے سسٹم میں شامل کر دیا گیا۔`,
      type: "SUCCESS",
      category: "TENANT",
      target_role: "SUPER_ADMIN",
    });
    setActionNotice(`✓ Tenant "${res.school.name}" onboarded & Principal credentials generated!`);
    refreshAll();
    setTimeout(() => setActionNotice(null), 4000);
  };

  const openBillingModal = (sch: School) => {
    setSelectedBillingSchool(sch);
    setBillingForm({
      mrr_pkr: sch.mrr_pkr !== undefined ? sch.mrr_pkr : (sch.plan === "PREMIUM" ? 55000 : 35000),
      plan: sch.plan || "STANDARD",
      status: sch.status || "ACTIVE",
      billing_note: sch.billing_note || "",
    });
    setShowBillingModal(true);
  };

  const handleBillingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBillingSchool) return;
    updateSchoolBilling(selectedBillingSchool.id, billingForm);
    notify({
      title: "Plan & Billing Updated",
      title_ur: "اسکول پلان و بلنگ اپ ڈیٹ",
      message: `${selectedBillingSchool.name}: Custom MRR set to PKR ${billingForm.mrr_pkr}/mo (${billingForm.plan}).`,
      message_ur: `${selectedBillingSchool.name} کی بلنگ تفصیلات محفوظ ہو گئیں۔`,
      type: "SUCCESS",
      category: "TENANT",
      target_role: "SUPER_ADMIN",
    });
    setShowBillingModal(false);
    setActionNotice(`✓ Plan & billing customized for ${selectedBillingSchool.name}. MRR updated!`);
    refreshAll();
    setTimeout(() => setActionNotice(null), 4000);
  };

  const copyToClipboard = (text: string, field: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const copyAllCredentials = () => {
    if (!createdCredentials) return;
    const summary = `Attendlix School Management Portal — Principal Login Credentials
---------------------------------------------------------------
School Name: ${createdCredentials.schoolName}
Tenant ID: ${createdCredentials.schoolId}
Principal Name: ${createdCredentials.principalName}
Login Identifier: ${createdCredentials.principalId}
Temporary Password: ${createdCredentials.password}
Portal URL: https://attendlix.vercel.app/login

(Save these credentials or send them directly to the principal on WhatsApp)`;
    copyToClipboard(summary, "all");
  };

  const getWhatsAppShareUrl = () => {
    if (!createdCredentials) return "#";
    const phone = normalizePakistaniPhone(createdCredentials.phone || "");
    const message = `Assalam-o-Alaikum! 🌟
Your Attendlix School Management Portal has been provisioned:

🏫 School: ${createdCredentials.schoolName}
👤 Principal Login ID: ${createdCredentials.principalId}
🔑 Temporary Password: ${createdCredentials.password}
🌐 Login URL: https://attendlix.vercel.app/login

You can log in and begin managing classes, admissions, attendance, and fee collection right away.`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  };

  const openPaymentModal = (sch: School) => {
    setSelectedPaymentSchool(sch);
    setPaymentForm({
      bank_name: sch.bank_name || "",
      bank_account_title: sch.bank_account_title || "",
      bank_account_number: sch.bank_account_number || "",
      easypaisa_title: sch.easypaisa_title || "",
      easypaisa_number: sch.easypaisa_number || "",
      jazzcash_title: sch.jazzcash_title || "",
      jazzcash_number: sch.jazzcash_number || "",
    });
    setShowPaymentModal(true);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPaymentSchool) return;
    updateSchoolPaymentDetails(selectedPaymentSchool.id, paymentForm);
    notify({
      title: "Payment Accounts Configured",
      title_ur: "ادائیگی اکاؤنٹس ترتیب دیے گئے",
      message: `Receiving bank and mobile wallet accounts updated for ${selectedPaymentSchool.name}.`,
      message_ur: `اسکول کے بینک اور والٹ اکاؤنٹس اپ ڈیٹ ہو گئے۔`,
      type: "SUCCESS",
      category: "TENANT",
      target_role: "SUPER_ADMIN",
    });
    setShowPaymentModal(false);
    setActionNotice(`✓ Payment accounts updated for ${selectedPaymentSchool.name}`);
    refreshAll();
    setTimeout(() => setActionNotice(null), 4000);
  };

  const openPrincipalProfileModal = (sch: School) => {
    setSelectedProfileSchool(sch);
    const principal = getSchoolPrincipal(sch.id);
    setSelectedPrincipal(principal);
    setProfilePasswordInput(principal?.tempPassword || "admin");
    setShowProfilePassword(false);
    setProfileNotice(null);
    setShowProfileModal(true);
  };

  const handleUpdatePrincipalPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfileSchool || !profilePasswordInput.trim()) return;

    if (profilePasswordInput.trim().length < 4) {
      setProfileNotice({
        type: "error",
        text: "Password must be at least 4 characters long.",
      });
      return;
    }

    setIsUpdatingPrincipalPassword(true);
    setProfileNotice(null);

    const res = updatePrincipalCredentialsBySchool(selectedProfileSchool.id, {
      password: profilePasswordInput.trim(),
    });

    if (res.success && res.principal) {
      setSelectedPrincipal(res.principal);
      notify({
        title: "Principal Credentials Updated",
        title_ur: "پرنسپل پاس ورڈ اپ ڈیٹ",
        message: `Login password for ${selectedProfileSchool.name} principal was updated and synced in real-time.`,
        message_ur: `پرنسپل کا لاگ ان پاس ورڈ کامیابی سے تبدیل ہو گیا۔`,
        type: "SUCCESS",
        category: "ACCOUNT",
        target_role: "SUPER_ADMIN",
      });
      setProfileNotice({
        type: "success",
        text: `✓ Active password updated to "${profilePasswordInput.trim()}". Synced in real-time across portal!`,
      });
      setActionNotice(`✓ Principal credentials updated for ${selectedProfileSchool.name}.`);
      setTimeout(() => setActionNotice(null), 4000);
    } else {
      setProfileNotice({
        type: "error",
        text: res.error || "Failed to update principal password.",
      });
    }

    setIsUpdatingPrincipalPassword(false);
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  // Filtered schools
  const filteredSchools = schoolsList.filter((s) => {
    const matchSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.phone.includes(searchQuery);
    const matchStatus = statusFilter === "ALL" || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  useEffect(() => {
    setSchoolsPage(1);
  }, [searchQuery, statusFilter]);

  const effectiveSchoolsPage = Math.min(
    schoolsPage,
    Math.max(1, Math.ceil(filteredSchools.length / ADMIN_PAGE_SIZE))
  );
  const paginatedSchools = filteredSchools.slice(
    (effectiveSchoolsPage - 1) * ADMIN_PAGE_SIZE,
    effectiveSchoolsPage * ADMIN_PAGE_SIZE
  );

  const effectiveStatsPage = Math.min(
    statsPage,
    Math.max(1, Math.ceil(schoolsList.length / ADMIN_PAGE_SIZE))
  );
  const paginatedStatsSchools = schoolsList.slice(
    (effectiveStatsPage - 1) * ADMIN_PAGE_SIZE,
    effectiveStatsPage * ADMIN_PAGE_SIZE
  );

  const adminNavItems: DashboardNavItem[] = [
    { id: "schools", label: t.tenantSchools || "Schools & Tenants", icon: Building2, badge: schoolsList.length },
    { id: "stats", label: t.platformOverview || "Platform Stats & MRR", icon: TrendingUp },
    { id: "settings", label: t.tabSettings || "Settings", icon: Settings },
  ];

  return (
    <DashboardShell
      currentUser={currentUser}
      schoolName="Attendlix Platform Admin"
      schoolCity="Global"
      tenantId="PLATFORM-GLOBAL"
      navItems={adminNavItems}
      activeTab={activeTab}
      onTabChange={(tabId) => setActiveTab(tabId as any)}
      onLogout={handleLogout}
    >
      <div className="space-y-6">
        {/* Banner */}
        {actionNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: PERSONAL SETTINGS */}
        {/* ========================================================================= */}
        {activeTab === "settings" && (
          <UserSettingsTab
            currentUser={currentUser}
            onUserUpdate={(updated) => setCurrentUser(updated)}
          />
        )}

        {/* ========================================================================= */}
        {/* TAB 1: REGISTERED SCHOOL TENANTS */}
        {/* ========================================================================= */}
        {activeTab === "schools" && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {t.tenantSchools || "Registered School Tenants"}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Manage multi-tenant school onboarding, billing plans, credentials, and payment accounts across Pakistan.
                </p>
              </div>

              <button
                onClick={openOnboardModal}
                className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-emerald-300" />
                <span>{t.onboardSchool}</span>
              </button>
            </div>

            {/* Filter and Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 max-w-sm w-full">
            <Search className="w-4 h-4 absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by school name, city, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 rtl:pl-3 rtl:pr-9 py-2.5 min-h-[44px] rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs text-slate-900"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none py-1.5 w-full sm:w-auto">
            {(["ALL", "ACTIVE", "TRIAL", "SUSPENDED"] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold whitespace-nowrap transition-all flex-shrink-0 cursor-pointer ${
                  statusFilter === status
                    ? "bg-slate-900 text-white shadow-2xs font-bold"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Schools / Tenants Management: Mobile Cards on < 768px, Table on >= 768px */}
        
        {/* 1. Mobile Cards View (< 768px) */}
        <div className="space-y-3 block md:hidden">
          {filteredSchools.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200">
              {isRtl ? "تلاش کے مطابق کوئی اسکول نہیں ملا۔" : "No school tenants match the search filter."}
            </div>
          ) : (
            paginatedSchools.map((sch) => {
              const isActive = sch.status === "ACTIVE";
              const isTrial = sch.status === "TRIAL";
              const isSuspended = sch.status === "SUSPENDED";

              return (
                <div
                  key={sch.id}
                  className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openPrincipalProfileModal(sch)}
                        className="font-bold text-slate-900 text-sm text-start cursor-pointer hover:text-emerald-700 hover:underline transition-colors block truncate max-w-full"
                        title="View Principal Profile & Credentials"
                      >
                        {sch.name}
                      </button>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <span>{sch.city}</span>
                        <span>•</span>
                        <span className="font-mono" dir="ltr">{sch.phone}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">ID: {sch.id}</div>
                    </div>

                    <div className="flex-shrink-0">
                      {isActive && (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200">
                          ACTIVE
                        </span>
                      )}
                      {isTrial && (
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-bold text-xs border border-amber-200">
                          TRIAL ({sch.trial_days_left || 14}d)
                        </span>
                      )}
                      {isSuspended && (
                        <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200">
                          SUSPENDED
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                    <div className="p-2 rounded-xl bg-slate-50 space-y-0.5">
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        {isRtl ? "طلباء" : "Enrolled"}
                      </span>
                      <div className="font-extrabold text-slate-900 tabular-nums">
                        {sch.student_count ?? 0} {isRtl ? "طلباء" : "Students"}
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 space-y-0.5">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Plan & MRR</span>
                      <div className="font-extrabold text-emerald-700 flex items-center gap-1 tabular-nums">
                        <span>PKR {(sch.mrr_pkr !== undefined ? sch.mrr_pkr : (sch.plan === "PREMIUM" ? 55000 : sch.plan === "TRIAL" ? 0 : 35000)).toLocaleString()}</span>
                        <span className="text-[10px] font-normal text-slate-500">/mo</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-semibold truncate">
                        {sch.plan || "STANDARD"} {sch.billing_note && `• ${sch.billing_note}`}
                      </div>
                    </div>
                  </div>

                  {/* Payment Accounts Preview */}
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                    <div className="text-[10px] uppercase font-bold text-slate-400 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>Receiving Accounts</span>
                      </span>
                      <span className="text-emerald-700 font-semibold">{sch.bank_name ? "Configured ✓" : "Pending"}</span>
                    </div>
                    <div className="text-slate-700 font-medium truncate text-[11px]">
                      🏦 {sch.bank_name || "Bank not set"} • <span className="font-mono">{sch.bank_account_number || "IBAN not set"}</span>
                    </div>
                    <div className="text-slate-500 text-[10px] flex items-center gap-2 font-mono">
                      <span>EP: {sch.easypaisa_number || "—"}</span>
                      <span>•</span>
                      <span>JC: {sch.jazzcash_number || "—"}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => openPrincipalProfileModal(sch)}
                      className="flex-1 py-2 px-3 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t.showProfile || "Show Profile"}</span>
                    </button>

                    <button
                      onClick={() => openBillingModal(sch)}
                      className="flex-1 py-2 px-3 min-h-[44px] rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t.editPlanBilling || "Edit Plan & Billing"}</span>
                    </button>

                    <button
                      onClick={() => openPaymentModal(sch)}
                      className="flex-1 py-2 px-3 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{t.editPaymentDetails || "Edit Payment Details"}</span>
                    </button>

                    {!isActive && (
                      <button
                        onClick={() => handleStatusChange(sch.id, "ACTIVE")}
                        className="flex-1 py-2.5 px-3 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>{t.activate}</span>
                      </button>
                    )}

                    {isTrial && (
                      <button
                        onClick={() => handleExtendTrial(sch.id)}
                        className="flex-1 py-2.5 px-3 min-h-[44px] rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Clock className="w-4 h-4" />
                        <span>+14 Days</span>
                      </button>
                    )}

                    {!isSuspended && (
                      <button
                        onClick={() => handleStatusChange(sch.id, "SUSPENDED")}
                        className="flex-1 py-2.5 px-3 min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Pause className="w-4 h-4" />
                        <span>{t.suspend}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 2. Desktop Table View (>= 768px) */}
        <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-2xs">
          <table className="w-full text-start text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4 sm:px-6">School Tenant</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Contact Phone</th>
                <th className="py-3 px-4 text-center">Students</th>
                <th className="py-3 px-4">Plan & MRR</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-end">Tenant Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedSchools.map((sch) => {
                const isActive = sch.status === "ACTIVE";
                const isTrial = sch.status === "TRIAL";
                const isSuspended = sch.status === "SUSPENDED";

                return (
                  <tr key={sch.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6">
                      <button
                        type="button"
                        onClick={() => openPrincipalProfileModal(sch)}
                        className="font-bold text-slate-900 text-start cursor-pointer hover:text-emerald-700 hover:underline transition-colors block"
                        title="View Principal Profile & Credentials"
                      >
                        {sch.name}
                      </button>
                      <div className="text-[10px] text-slate-400 font-mono">ID: {sch.id}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <CreditCard className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                        <span className="truncate max-w-[160px]">{sch.bank_name || "Bank unset"}</span>
                        <span>•</span>
                        <span className="font-mono text-[10px]">{sch.easypaisa_number || sch.jazzcash_number || "No wallet"}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">{sch.city}</td>
                    <td className="py-3.5 px-4 text-slate-600 font-mono text-xs">{sch.phone}</td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-900 tabular-nums">
                      {sch.student_count ?? 0}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        <span>{sch.plan || "STANDARD"}</span>
                        {sch.billing_note && (
                          <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[9px] font-medium border border-slate-200 truncate max-w-[120px]">
                            {sch.billing_note}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-emerald-600 font-semibold tabular-nums">
                        PKR {(sch.mrr_pkr !== undefined ? sch.mrr_pkr : (sch.plan === "PREMIUM" ? 55000 : sch.plan === "TRIAL" ? 0 : 35000)).toLocaleString()} / mo
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {isActive && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                          ACTIVE
                        </span>
                      )}
                      {isTrial && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-[10px] border border-amber-200">
                          TRIAL ({sch.trial_days_left || 14}d)
                        </span>
                      )}
                      {isSuspended && (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200">
                          SUSPENDED
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          onClick={() => openPrincipalProfileModal(sch)}
                          className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-[11px] shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                          title="View Principal Profile & Credentials"
                        >
                          <UserCheck className="w-3 h-3 text-emerald-600" />
                          <span>{t.showProfile || "Show Profile"}</span>
                        </button>

                        <button
                          onClick={() => openBillingModal(sch)}
                          className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-800 font-semibold text-[11px] shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                          title="Edit Custom MRR, Plan Tier, and Status"
                        >
                          <SlidersHorizontal className="w-3 h-3 text-emerald-600" />
                          <span>{t.editPlanBilling || "Edit Plan & Billing"}</span>
                        </button>

                        <button
                          onClick={() => openPaymentModal(sch)}
                          className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-[11px] shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                          title="Configure Bank, JazzCash & Easypaisa Accounts"
                        >
                          <CreditCard className="w-3 h-3 text-slate-500" />
                          <span>{t.editPaymentDetails || "Payment Accounts"}</span>
                        </button>

                        {!isActive && (
                          <button
                            onClick={() => handleStatusChange(sch.id, "ACTIVE")}
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs transition-all cursor-pointer"
                            title="Activate School Subscription"
                          >
                            {t.activate}
                          </button>
                        )}

                        {isTrial && (
                          <button
                            onClick={() => handleExtendTrial(sch.id)}
                            className="px-2 py-1.5 min-h-[36px] rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 font-semibold text-[11px] transition-all cursor-pointer"
                            title="Add 14 days to free trial"
                          >
                            +14 Days
                          </button>
                        )}

                        {!isSuspended && (
                          <button
                            onClick={() => handleStatusChange(sch.id, "SUSPENDED")}
                            className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 font-semibold text-[11px] transition-all cursor-pointer"
                            title="Suspend Tenant Access"
                          >
                            {t.suspend}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <PaginationControls
          currentPage={effectiveSchoolsPage}
          totalItems={filteredSchools.length}
          pageSize={ADMIN_PAGE_SIZE}
          onPageChange={setSchoolsPage}
          isRtl={isRtl}
        />
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PLATFORM STATS & MRR ANALYTICS */}
        {/* ========================================================================= */}
        {activeTab === "stats" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {t.platformOverview || "Platform Stats & MRR Analytics"}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Platform metrics, subscription health, MRR recurring revenue, and tenant distribution across Pakistan.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setActiveTab("schools")}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold text-xs shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <span>View Tenants Directory</span>
                </button>
                <button
                  onClick={openOnboardModal}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-emerald-300" />
                  <span>{t.onboardSchool}</span>
                </button>
              </div>
            </div>

            {/* 4 Platform Stats Cards with Mini Sparklines & Depth */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Total Schools */}
              <div
                onClick={() => {
                  setActiveTab("schools");
                  setStatusFilter("ALL");
                }}
                className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden flex flex-col justify-between space-y-3 cursor-pointer hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md transition-all group"
                title="Click to view all registered school tenants"
              >
                <div>
                  <div className="flex items-center justify-between text-slate-500 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.totalSchools}</span>
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                      <Building2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-3xl font-extrabold text-slate-900 tracking-tight">{platformStats?.totalSchools || 0}</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">Isolated database tenants</div>
                </div>
                <div className="pt-2 border-t border-slate-50 flex items-center justify-between">
                  <SparklineGreenWave />
                  <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-0.5 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                    <span>Tenants</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              {/* Card 2: Active Subscriptions */}
              <div
                onClick={() => {
                  setActiveTab("schools");
                  setStatusFilter("ACTIVE");
                }}
                className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden flex flex-col justify-between space-y-3 cursor-pointer hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md transition-all group"
                title="Click to filter active paid subscriptions"
              >
                <div>
                  <div className="flex items-center justify-between text-slate-500 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.activeSubscriptions}</span>
                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-100 transition-colors">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-3xl font-extrabold text-blue-600 tracking-tight">{platformStats?.activeSubscriptions || 0}</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                    {platformStats?.totalSchools
                      ? Math.round((platformStats.activeSubscriptions / platformStats.totalSchools) * 100)
                      : 0}
                    % conversion rate
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-50 flex items-center justify-between">
                  <SparklineBluePulse />
                  <span className="text-[11px] font-bold text-blue-700 flex items-center gap-0.5 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                    <span>Active Only</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              {/* Card 3: Total Students Platform */}
              <div
                onClick={() => {
                  setActiveTab("schools");
                  setStatusFilter("ALL");
                }}
                className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden flex flex-col justify-between space-y-3 cursor-pointer hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md transition-all group"
                title="Click to inspect campus student rosters"
              >
                <div>
                  <div className="flex items-center justify-between text-slate-500 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.totalStudentsPlatform}</span>
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-600 group-hover:bg-amber-100 transition-colors">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-3xl font-extrabold text-slate-900 tracking-tight">{platformStats?.totalStudentsPlatform || 0}</div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">Enrolled across all campuses</div>
                </div>
                <div className="pt-2 border-t border-slate-50 flex items-center justify-between">
                  <MiniBarChart />
                  <span className="text-[11px] font-bold text-amber-700 flex items-center gap-0.5 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                    <span>Campuses</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              {/* Card 4: Platform MRR */}
              <div className="p-5 rounded-2xl bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden flex flex-col justify-between space-y-3 group">
                <div>
                  <div className="flex items-center justify-between text-slate-500 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.platformMRR}</span>
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-600 tracking-tight">
                    PKR {(platformStats?.platformMRR || 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400 mt-0.5">Recurring SaaS billing in PKR</div>
                </div>
                <div className="pt-2 border-t border-slate-50 flex items-center justify-between">
                  <SparklineAmberWave />
                  <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-0.5">
                    <span>Active Revenue</span>
                  </span>
                </div>
              </div>
            </div>

            {/* MRR Contribution by School Tenant */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">Monthly Recurring Revenue (MRR) Breakdown</h3>
                  <p className="text-xs text-slate-500">Subscription revenue and billing notes per active tenant</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 self-start sm:self-auto">
                  Total MRR: PKR {(platformStats?.platformMRR || 0).toLocaleString()} / mo
                </span>
              </div>

              {/* Mobile MRR Cards (< 768px) */}
              <div className="space-y-2.5 md:hidden">
                {paginatedStatsSchools.map((sch) => (
                  <div key={sch.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{sch.name}</div>
                        <div className="text-[10px] text-slate-500">{sch.city} • {sch.student_count ?? 0} students</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold flex-shrink-0 ${
                        sch.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          : sch.status === "TRIAL"
                          ? "bg-amber-100 text-amber-800 border border-amber-200"
                          : "bg-rose-100 text-rose-800 border border-rose-200"
                      }`}>
                        {sch.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70">
                      <span className="font-semibold text-slate-700">{sch.plan || "STANDARD"}</span>
                      <span className="font-extrabold text-emerald-700 tabular-nums">
                        PKR {(sch.mrr_pkr !== undefined ? sch.mrr_pkr : (sch.plan === "PREMIUM" ? 55000 : sch.plan === "TRIAL" ? 0 : 35000)).toLocaleString()} / mo
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop MRR Table (>= 768px) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-2.5 rounded-s-xl">School Tenant</th>
                      <th className="px-4 py-2.5">City</th>
                      <th className="px-4 py-2.5">Students</th>
                      <th className="px-4 py-2.5">Plan & Note</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-end rounded-e-xl">Monthly MRR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans">
                    {paginatedStatsSchools.map((sch) => (
                      <tr key={sch.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {sch.name}
                          <div className="text-[10px] font-mono text-slate-400 font-normal">ID: {sch.id}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{sch.city}</td>
                        <td className="px-4 py-3 font-semibold text-slate-800 tabular-nums">{sch.student_count ?? 0}</td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-slate-800">{sch.plan || "STANDARD"}</span>
                          {sch.billing_note && (
                            <span className="ms-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                              {sch.billing_note}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            sch.status === "ACTIVE"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              : sch.status === "TRIAL"
                              ? "bg-amber-100 text-amber-800 border border-amber-200"
                              : "bg-rose-100 text-rose-800 border border-rose-200"
                          }`}>
                            {sch.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-end font-extrabold text-emerald-700 tabular-nums">
                          PKR {(sch.mrr_pkr !== undefined ? sch.mrr_pkr : (sch.plan === "PREMIUM" ? 55000 : sch.plan === "TRIAL" ? 0 : 35000)).toLocaleString()} / mo
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationControls
                currentPage={effectiveStatsPage}
                totalItems={schoolsList.length}
                pageSize={ADMIN_PAGE_SIZE}
                onPageChange={setStatsPage}
                isRtl={isRtl}
              />
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: ONBOARD NEW SCHOOL MANUALLY */}
      {/* ========================================================================= */}
      {showOnboardModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Onboard New School Tenant</h3>
                <p className="text-xs text-slate-500">Provisions isolated tenant & generates Principal credentials</p>
              </div>
              <button
                onClick={() => setShowOnboardModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleOnboardSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">School / Campus Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Beaconhouse Senior Campus"
                    value={onboardForm.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setOnboardForm((prev) => ({
                        ...prev,
                        name,
                        principalId: generatePrincipalId(name, prev.city),
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Principal / Owner Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Asim Farooq"
                    value={onboardForm.principalName}
                    onChange={(e) => setOnboardForm({ ...onboardForm, principalName: e.target.value })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <select
                    value={onboardForm.city}
                    onChange={(e) => {
                      const city = e.target.value;
                      setOnboardForm((prev) => ({
                        ...prev,
                        city,
                        principalId: generatePrincipalId(prev.name, city),
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="Lahore">Lahore</option>
                    <option value="Karachi">Karachi</option>
                    <option value="Islamabad">Islamabad</option>
                    <option value="Rawalpindi">Rawalpindi</option>
                    <option value="Faisalabad">Faisalabad</option>
                    <option value="Peshawar">Peshawar</option>
                    <option value="Multan">Multan</option>
                    <option value="Quetta">Quetta</option>
                    <option value="Sialkot">Sialkot</option>
                    <option value="Gujranwala">Gujranwala</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Principal Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    placeholder="0300-1234567"
                    value={onboardForm.phone}
                    onChange={(e) => setOnboardForm({ ...onboardForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email</label>
                  <input
                    type="email"
                    placeholder="principal@school.edu.pk"
                    value={onboardForm.email}
                    onChange={(e) => setOnboardForm({ ...onboardForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Plan & Pricing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subscription Plan *</label>
                  <select
                    value={onboardForm.plan}
                    onChange={(e) => {
                      const plan = e.target.value;
                      const mrr = plan === "PREMIUM" ? 55000 : plan === "STANDARD" ? 35000 : 0;
                      setOnboardForm({ ...onboardForm, plan, mrr_pkr: mrr });
                    }}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="STANDARD">Campus Standard (PKR 35,000)</option>
                    <option value="PREMIUM">Campus Enterprise (PKR 55,000)</option>
                    <option value="TRIAL">14-Day Free Trial (PKR 0)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Custom Monthly MRR (PKR) *</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={onboardForm.mrr_pkr}
                    onChange={(e) => setOnboardForm({ ...onboardForm, mrr_pkr: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                    placeholder="35000"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Billing / Contract Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Founding School Partner, 25% Off Annual Agreement"
                    value={onboardForm.billing_note}
                    onChange={(e) => setOnboardForm({ ...onboardForm, billing_note: e.target.value })}
                    className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Auto-Generated Principal Credentials Box */}
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Auto-Generated Principal Credentials</span>
                  </span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full font-semibold">
                    Instant Provisioning
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Generated Principal Login ID */}
                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-900 mb-1">Principal Login ID</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        required
                        value={onboardForm.principalId}
                        onChange={(e) => setOnboardForm({ ...onboardForm, principalId: e.target.value })}
                        className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-emerald-300 bg-white text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setOnboardForm({
                            ...onboardForm,
                            principalId: generatePrincipalId(onboardForm.name, onboardForm.city),
                          })
                        }
                        title="Regenerate Login ID"
                        className="px-2.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-700 flex items-center justify-center transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Generated Temporary Password */}
                  <div>
                    <label className="block text-[11px] font-semibold text-emerald-900 mb-1">Temporary Password</label>
                    <div className="flex gap-1.5">
                      <div className="relative flex-1">
                        <input
                          type={showOnboardPassword ? "text" : "password"}
                          required
                          value={onboardForm.principalPassword}
                          onChange={(e) => setOnboardForm({ ...onboardForm, principalPassword: e.target.value })}
                          className="w-full min-h-[44px] ps-3 pe-10 py-2 text-xs font-mono font-bold rounded-xl border border-emerald-300 bg-white text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowOnboardPassword((prev) => !prev)}
                          aria-label={showOnboardPassword ? "Hide password" : "Show password"}
                          className="absolute inset-y-0 end-0 px-2.5 flex items-center justify-center text-emerald-700 hover:text-emerald-950 min-h-[44px] min-w-[40px] cursor-pointer"
                        >
                          {showOnboardPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setOnboardForm({
                            ...onboardForm,
                            principalPassword: generateStrongPassword(),
                          })
                        }
                        title="Regenerate Strong Password"
                        className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-700 flex items-center justify-center transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-emerald-800">
                  Credentials summary with 1-click Copy and WhatsApp sharing will be displayed immediately after submission.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowOnboardModal(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-bold shadow-2xs flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Onboard Tenant & Issue Credentials</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDIT PLAN & BILLING */}
      {/* ========================================================================= */}
      {showBillingModal && selectedBillingSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-emerald-600" />
                  <span>{t.editPlanBilling || "Edit Plan & Billing"}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customize subscription rate and status for <strong>{selectedBillingSchool.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setShowBillingModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBillingSubmit} className="space-y-4 text-xs">
              {/* Monthly Charge / MRR (PKR) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {t.monthlyChargeMRR || "Monthly Charge / MRR (PKR)"} *
                  </label>
                  <span className="text-[11px] text-emerald-600 font-bold font-mono">
                    PKR {Number(billingForm.mrr_pkr || 0).toLocaleString()} / month
                  </span>
                </div>
                <input
                  type="number"
                  required
                  min={0}
                  step={500}
                  value={billingForm.mrr_pkr}
                  onChange={(e) => setBillingForm({ ...billingForm, mrr_pkr: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                  placeholder="e.g. 35000"
                />
                {/* Quick preset chips */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[15000, 25000, 35000, 50000, 75000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setBillingForm({ ...billingForm, mrr_pkr: amt })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                        billingForm.mrr_pkr === amt
                          ? "bg-emerald-50 border-emerald-300 text-emerald-700 shadow-2xs"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      PKR {amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Plan / Tier Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Plan Tier / Package *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "STANDARD", label: "Standard", desc: "PKR 35k base" },
                    { id: "PREMIUM", label: "Premium", desc: "PKR 55k enterprise" },
                    { id: "TRIAL", label: "Trial", desc: "Free trial" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setBillingForm({ ...billingForm, plan: p.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        billingForm.plan === p.id
                          ? "border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="font-bold text-xs text-slate-900">{p.label}</div>
                      <div className="text-[10px] text-slate-500">{p.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Plan / Billing Note */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.planNote || "Plan / Billing Note"}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Founding Discount, Custom Partner, 30% Off Early Adopter"
                  value={billingForm.billing_note}
                  onChange={(e) => setBillingForm({ ...billingForm, billing_note: e.target.value })}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Custom label shown in the tenant table to highlight special discounts or agreements.
                </p>
              </div>

              {/* Subscription Status */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.subscriptionStatus || "Subscription Status"} *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setBillingForm({ ...billingForm, status: "ACTIVE" })}
                    className={`py-2 px-3 rounded-xl border text-center font-bold text-xs transition-all ${
                      billingForm.status === "ACTIVE"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                    }`}
                  >
                    ✓ ACTIVE
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingForm({ ...billingForm, status: "TRIAL" })}
                    className={`py-2 px-3 rounded-xl border text-center font-bold text-xs transition-all ${
                      billingForm.status === "TRIAL"
                        ? "bg-amber-500 text-white border-amber-500 shadow-2xs"
                        : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                    }`}
                  >
                    ⏳ TRIAL
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingForm({ ...billingForm, status: "SUSPENDED" })}
                    className={`py-2 px-3 rounded-xl border text-center font-bold text-xs transition-all ${
                      billingForm.status === "SUSPENDED"
                        ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                        : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                    }`}
                  >
                    ⏸ SUSPENDED
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowBillingModal(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-2xs flex items-center gap-1.5 transition-all"
                >
                  <Check className="w-4 h-4" />
                  <span>{t.saveBilling || "Save Plan & Billing"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: GENERATED PRINCIPAL CREDENTIALS SUMMARY */}
      {/* ========================================================================= */}
      {showCredentialsModal && createdCredentials && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-2xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{t.principalCredentials || "Principal Credentials Summary"}</h3>
                  <p className="text-xs text-slate-500">School tenant & principal login provisioned cleanly</p>
                </div>
              </div>
              <button
                onClick={() => setShowCredentialsModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
              <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Tenant Active: {createdCredentials.schoolName}</span>
              </div>
              <p className="text-[11px] text-emerald-800">
                Save or send these login details to the principal immediately. They can log in directly at the unified portal.
              </p>
            </div>

            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3 font-mono text-xs">
              {/* School Name & ID */}
              <div className="flex items-center justify-between py-1 border-b border-slate-200/60 font-sans">
                <span className="text-slate-500 text-xs">School Tenant</span>
                <span className="font-bold text-slate-800 text-xs">
                  {createdCredentials.schoolName}{" "}
                  <span className="text-slate-400 font-mono text-[10px]">({createdCredentials.schoolId})</span>
                </span>
              </div>

              {/* Principal Name */}
              <div className="flex items-center justify-between py-1 border-b border-slate-200/60 font-sans">
                <span className="text-slate-500 text-xs">Principal Name</span>
                <span className="font-bold text-slate-800 text-xs">{createdCredentials.principalName}</span>
              </div>

              {/* Principal Login ID */}
              <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider font-sans">Principal Login ID</div>
                  <div className="font-bold text-sm text-emerald-700">{createdCredentials.principalId}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(createdCredentials.principalId, "id")}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-sans text-xs flex items-center gap-1 shadow-2xs transition-colors"
                >
                  {copiedField === "id" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  <span>{copiedField === "id" ? "Copied" : "Copy ID"}</span>
                </button>
              </div>

              {/* Temporary Password */}
              <div className="flex items-center justify-between py-1.5 border-b border-slate-200/60 gap-2">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider font-sans">Temporary Password</div>
                  <div className="font-bold text-sm text-slate-900 tracking-wide">
                    {showCreatedPassword ? createdCredentials.password : "••••••••••••"}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCreatedPassword((prev) => !prev)}
                    aria-label={showCreatedPassword ? "Hide password" : "Show password"}
                    className="p-2 min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center shadow-2xs transition-colors"
                  >
                    {showCreatedPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(createdCredentials.password, "pass")}
                    className="px-2.5 py-1.5 min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-sans text-xs flex items-center gap-1 shadow-2xs transition-colors"
                  >
                    {copiedField === "pass" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                    <span>{copiedField === "pass" ? "Copied" : "Copy Password"}</span>
                  </button>
                </div>
              </div>

              {/* Login Portal URL */}
              <div className="flex items-center justify-between py-1.5 font-sans">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">Login Portal URL</div>
                  <div className="text-xs text-blue-600 font-semibold truncate max-w-[190px] sm:max-w-[280px]">
                    https://attendlix.vercel.app/login
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard("https://attendlix.vercel.app/login", "link")}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs flex items-center gap-1 shadow-2xs transition-colors"
                >
                  {copiedField === "link" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  <span>{copiedField === "link" ? "Copied" : "Copy Link"}</span>
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={copyAllCredentials}
                className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 min-h-[44px] transition-colors"
              >
                {copiedField === "all" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                <span>{copiedField === "all" ? "Credentials Block Copied!" : t.copyAllCredentials || "Copy All Credentials"}</span>
              </button>

              <a
                href={getWhatsAppShareUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs min-h-[44px] transition-all"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Share via WhatsApp</span>
              </a>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowCredentialsModal(false)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs min-h-[44px]"
              >
                Done & Return to Tenants
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* MODAL: EDIT SCHOOL PAYMENT ACCOUNTS */}
      {/* ========================================================================= */}
      {showPaymentModal && selectedPaymentSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-xl space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                  <span>{t.editPaymentDetails || "Edit Payment Accounts"}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure receiving accounts for <strong>{selectedPaymentSchool.name}</strong> ({selectedPaymentSchool.id})
                </p>
              </div>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-[11px] leading-relaxed">
              💡 <strong>Student & Parent Propagation:</strong> These credentials will immediately be visible to parents inside their &quot;Pay Fee&quot; modal on the Student Dashboard for this specific school.
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4 text-xs">
              {/* 1. Official Bank Account */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 text-blue-600" />
                  <span>{t.bankDetails || "Bank Account Details"}</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">{t.bankName || "Bank Name"}</label>
                  <input
                    type="text"
                    placeholder="e.g. Meezan Bank, HBL, Bank Alfalah"
                    value={paymentForm.bank_name}
                    onChange={(e) => setPaymentForm({ ...paymentForm, bank_name: e.target.value })}
                    className="w-full px-3 py-2 min-h-[40px] text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">{t.accountTitle || "Account Title"}</label>
                    <input
                      type="text"
                      placeholder="e.g. Beacon Grammar System"
                      value={paymentForm.bank_account_title}
                      onChange={(e) => setPaymentForm({ ...paymentForm, bank_account_title: e.target.value })}
                      className="w-full px-3 py-2 min-h-[40px] text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">{t.accountNumber || "Account Number / IBAN"}</label>
                    <input
                      type="text"
                      placeholder="e.g. PK64MEZN0001020304050607"
                      value={paymentForm.bank_account_number}
                      onChange={(e) => setPaymentForm({ ...paymentForm, bank_account_number: e.target.value })}
                      className="w-full px-3 py-2 min-h-[40px] text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Easypaisa Account */}
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/30 space-y-3">
                <div className="font-bold text-emerald-900 text-xs flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-emerald-600" />
                  <span>{t.easypaisaDetails || "Easypaisa Account"}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">{t.accountTitle || "Account Title"}</label>
                    <input
                      type="text"
                      placeholder="e.g. Beacon Grammar School"
                      value={paymentForm.easypaisa_title}
                      onChange={(e) => setPaymentForm({ ...paymentForm, easypaisa_title: e.target.value })}
                      className="w-full px-3 py-2 min-h-[40px] text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">{t.easypaisaNumber || "Easypaisa Mobile Number"}</label>
                    <input
                      type="tel"
                      placeholder="e.g. 0300-4567890"
                      value={paymentForm.easypaisa_number}
                      onChange={(e) => setPaymentForm({ ...paymentForm, easypaisa_number: e.target.value })}
                      className="w-full px-3 py-2 min-h-[40px] text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* 3. JazzCash Account */}
              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/30 space-y-3">
                <div className="font-bold text-rose-900 text-xs flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-rose-600" />
                  <span>{t.jazzcashDetails || "JazzCash Account"}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">{t.accountTitle || "Account Title"}</label>
                    <input
                      type="text"
                      placeholder="e.g. Beacon Grammar School"
                      value={paymentForm.jazzcash_title}
                      onChange={(e) => setPaymentForm({ ...paymentForm, jazzcash_title: e.target.value })}
                      className="w-full px-3 py-2 min-h-[40px] text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">{t.jazzcashNumber || "JazzCash Mobile Number"}</label>
                    <input
                      type="tel"
                      placeholder="e.g. 0300-4567890"
                      value={paymentForm.jazzcash_number}
                      onChange={(e) => setPaymentForm({ ...paymentForm, jazzcash_number: e.target.value })}
                      className="w-full px-3 py-2 min-h-[40px] text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-2xs transition-all"
                >
                  {t.save || "Save Payment Accounts"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PRINCIPAL PROFILE & CREDENTIALS (SUPER ADMIN VISIBILITY) */}
      {/* ========================================================================= */}
      {showProfileModal && selectedProfileSchool && selectedPrincipal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto m-2 p-5 sm:p-6 bg-white rounded-2xl border border-slate-200 shadow-2xl space-y-4 animate-scaleUp">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center font-bold">
                  <UserCheck className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <span>{t.principalProfile || "Principal Profile & Credentials"}</span>
                    <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-bold border border-purple-200">
                      Super Admin Access
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Full visibility and credential management for {selectedProfileSchool.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowProfileModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-base font-semibold"
              >
                ✕
              </button>
            </div>

            {/* Principal Identity Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  {selectedPrincipal.avatar_url ? (
                    <img
                      src={selectedPrincipal.avatar_url}
                      alt={selectedPrincipal.name}
                      className="w-12 h-12 rounded-xl object-cover border border-emerald-300 shadow-xs flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white font-extrabold text-base flex items-center justify-center shadow-xs flex-shrink-0">
                      {(selectedPrincipal.name || "P").substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                      <span>{selectedPrincipal.name || selectedProfileSchool.principal_name || "School Principal"}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        PRINCIPAL
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-medium mt-0.5">
                      {selectedProfileSchool.name} • {selectedProfileSchool.city}
                    </div>
                  </div>
                </div>

                <a
                  href={`https://wa.me/${normalizePakistaniPhone(selectedPrincipal.phone || selectedProfileSchool.phone || "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Principal</span>
                </a>
              </div>

              {/* Quick Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 text-xs font-mono">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-0.5">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">Login Identifier</div>
                  <div className="font-bold text-emerald-700 flex items-center justify-between">
                    <span className="truncate">{selectedPrincipal.identifier}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(selectedPrincipal.identifier, "prof_id")}
                      className="text-slate-400 hover:text-slate-700 font-sans text-[11px] flex items-center gap-1"
                    >
                      {copiedField === "prof_id" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === "prof_id" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-0.5">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">Tenant ID</div>
                  <div className="font-bold text-slate-800 flex items-center justify-between">
                    <span className="truncate">{selectedProfileSchool.id}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(selectedProfileSchool.id, "prof_sch_id")}
                      className="text-slate-400 hover:text-slate-700 font-sans text-[11px] flex items-center gap-1"
                    >
                      {copiedField === "prof_sch_id" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === "prof_sch_id" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-0.5">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">Official Email</div>
                  <div className="font-semibold text-slate-700 truncate">{selectedPrincipal.email || "Unset"}</div>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-0.5">
                  <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">Phone / WhatsApp</div>
                  <div className="font-semibold text-slate-700">{selectedPrincipal.phone || selectedProfileSchool.phone}</div>
                </div>
              </div>
            </div>

            {/* Current Active Password Card */}
            <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-950 text-xs flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-amber-600" />
                  <span>Current Active Principal Password</span>
                </span>
                <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                  Real-time Synced
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-amber-200">
                <div className="font-mono font-bold text-sm text-slate-900 tracking-wide">
                  {showProfilePassword
                    ? selectedPrincipal.tempPassword || "Not stored — set new password below"
                    : "••••••••••••"}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowProfilePassword(!showProfilePassword)}
                    className="p-1.5 min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center"
                    title={showProfilePassword ? "Hide password" : "Show password"}
                  >
                    {showProfilePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  {selectedPrincipal.tempPassword && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(selectedPrincipal.tempPassword || "", "prof_curr_pass")}
                      className="px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 shadow-2xs"
                    >
                      {copiedField === "prof_curr_pass" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                      <span>{copiedField === "prof_curr_pass" ? "Copied" : "Copy"}</span>
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[10px] text-amber-800">
                💡 Synced two-way: Reflects any updates made either by Super Admin here or by the Principal in Personal Settings.
              </p>
            </div>

            {/* Super Admin Password Reset / Override Form */}
            <form onSubmit={handleUpdatePrincipalPassword} className="space-y-3 p-3.5 rounded-xl border border-slate-200 bg-white">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Super Admin Password Override / Reset
                </label>
                <p className="text-[11px] text-slate-500 mb-2">
                  Assign a new password for this school&apos;s principal account. Takes effect immediately across all sessions.
                </p>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showOverridePassword ? "text" : "password"}
                      required
                      value={profilePasswordInput}
                      onChange={(e) => setProfilePasswordInput(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full min-h-[44px] ps-3 pe-11 py-2 text-xs font-mono font-bold rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOverridePassword((prev) => !prev)}
                      aria-label={showOverridePassword ? "Hide password" : "Show password"}
                      className="absolute inset-y-0 end-0 px-2.5 flex items-center justify-center text-slate-500 hover:text-slate-800 min-h-[44px] min-w-[44px] cursor-pointer"
                    >
                      {showOverridePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setProfilePasswordInput(generateStrongPassword())}
                      className="flex-1 sm:flex-none min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      title="Generate a strong random password"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Auto-Gen</span>
                    </button>
                    <button
                      type="submit"
                      disabled={isUpdatingPrincipalPassword}
                      className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-xl bg-[#0B3B2E] hover:bg-[#082C22] text-white font-bold text-xs shadow-2xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-300" />
                      <span>{isUpdatingPrincipalPassword ? "Updating..." : "Update Password"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {profileNotice && (
                <div
                  className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                    profileNotice.type === "success"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                  }`}
                >
                  {profileNotice.type === "success" ? (
                    <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  )}
                  <span>{profileNotice.text}</span>
                </div>
              )}
            </form>

            {/* Quick Share Credentials Footer */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const summary = `Attendlix Portal — Principal Login Details
-----------------------------------------------
School: ${selectedProfileSchool.name} (${selectedProfileSchool.id})
Principal: ${selectedPrincipal.name}
Login Identifier: ${selectedPrincipal.identifier}
Password: ${selectedPrincipal.tempPassword || "admin"}
Login URL: https://attendlix.vercel.app/login`;
                  copyToClipboard(summary, "prof_all");
                }}
                className="flex-1 py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                {copiedField === "prof_all" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                <span>{copiedField === "prof_all" ? "Credentials Copied!" : "Copy Full Details"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs min-h-[44px]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
