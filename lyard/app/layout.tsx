import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/app/context/AuthContext";
import { CartProvider } from "@/app/context/CartContext";
import ChatBot from "@/app/components/ChatBot";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Pages set their own title ("Cart"), shown as "Cart · LÄYRD".
  title: { template: "%s · LÄYRD", default: "LÄYRD · Espresso Shots & Cake-in-a-Can" },
  description:
    "LÄYRD makes layered espresso shots and cake-in-a-can desserts, fresh to order. Shop online, build a bundle, order for events or apply for wholesale.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme (light/dark) is set by the script below before the page paints
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <AuthProvider>
          <CartProvider>{children}</CartProvider>
          <ChatBot />
        </AuthProvider>
      </body>
    </html>
  );
}