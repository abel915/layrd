import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Track My Orders · LÄYRD").
export const metadata: Metadata = { title: "Track My Orders" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
