import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Home · LÄYRD").
export const metadata: Metadata = { title: "Home" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
