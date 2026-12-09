import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Verify Your Email · LÄYRD").
export const metadata: Metadata = { title: "Verify Your Email" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
