import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Live · LÄYRD").
export const metadata: Metadata = { title: "Live" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
