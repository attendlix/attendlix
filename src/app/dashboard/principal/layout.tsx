import React from "react";
import PrincipalPortalProvider from "@/components/principal/PrincipalPortalContext";

export default function PrincipalDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PrincipalPortalProvider>{children}</PrincipalPortalProvider>;
}
