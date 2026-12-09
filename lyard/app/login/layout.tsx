import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Log In · LÄYRD").
export const metadata: Metadata = { title: "Log In" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
