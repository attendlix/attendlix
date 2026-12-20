import React from "react";
import StudentPortalProvider from "@/components/student/StudentPortalContext";

export default function StudentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudentPortalProvider>{children}</StudentPortalProvider>;
}
