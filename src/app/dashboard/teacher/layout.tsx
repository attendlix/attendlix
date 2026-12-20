import React from "react";
import TeacherPortalProvider from "@/components/teacher/TeacherPortalContext";

export default function TeacherDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TeacherPortalProvider>{children}</TeacherPortalProvider>;
}
