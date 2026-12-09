import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Checkout · LÄYRD").
export const metadata: Metadata = { title: "Checkout" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
