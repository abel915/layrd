import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Forgot Password · LÄYRD").
export const metadata: Metadata = { title: "Forgot Password" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
