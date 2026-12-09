import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PortalShell } from "@/app/portal-ui/PortalUI";
export const metadata: Metadata = { title: "Wholesale Portal" };

export default function WholesaleLayout({ children }: { children: ReactNode }) {
  return <PortalShell kind="wholesale">{children}</PortalShell>;
}
