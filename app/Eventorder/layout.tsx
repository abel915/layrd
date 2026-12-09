import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Event Ordering · LÄYRD").
export const metadata: Metadata = { title: "Event Ordering" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
