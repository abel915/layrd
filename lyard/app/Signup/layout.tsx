import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Sign Up · LÄYRD").
export const metadata: Metadata = { title: "Sign Up" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
