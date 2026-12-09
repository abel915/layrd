import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Search · LÄYRD").
export const metadata: Metadata = { title: "Search" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
