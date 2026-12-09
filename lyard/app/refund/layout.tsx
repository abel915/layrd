import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Request a Refund · LÄYRD").
export const metadata: Metadata = { title: "Request a Refund" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
