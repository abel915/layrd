import type { Metadata } from "next";
import type { ReactNode } from "react";

// Browser tab title for this section (shown as "Cake-in-a-Can · LÄYRD").
export const metadata: Metadata = { title: "Cake-in-a-Can" };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
