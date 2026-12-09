import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Build a Bundle · LÄYRD").
export const metadata: Metadata = { title: "Build a Bundle" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
