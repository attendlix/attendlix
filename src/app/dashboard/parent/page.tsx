"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/store";

export default function ParentRedirect() {
  const router = useRouter();
  useEffect(() => {
    const user = getCurrentUser();
    router.replace(user ? "/dashboard/student" : "/login");
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center text-xs text-slate-500">
      Loading Student & Parent Portal...
    </div>
  );
}
