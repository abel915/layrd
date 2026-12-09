import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Apply for Wholesale · LÄYRD").
export const metadata: Metadata = { title: "Apply for Wholesale" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
