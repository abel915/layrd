import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Your Bag · LÄYRD").
export const metadata: Metadata = { title: "Your Bag" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
