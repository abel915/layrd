import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Order Confirmed · LÄYRD").
export const metadata: Metadata = { title: "Order Confirmed" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
