import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Contact Us · LÄYRD").
export const metadata: Metadata = { title: "Contact Us" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
