"use client";

// Small shield icon in the top bar (shop header and wholesale portal) for
// signed-in admins. It opens a dropdown with every admin page, styled like the
// header's "More ▾" menu. Guests, customers and wholesale buyers never see it.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/app/context/AuthContext";
import { ADMIN_ACTIONS, ADMIN_PAGES } from "@/app/admin/adminPages";

export default function AdminQuickNav() {
  const pathname = usePathname() ?? "";
  const { can, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Close on navigation, Escape, or a click outside the menu
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (loading || !can("admin:portal")) return null;

  return (
    <div ref={boxRef} className="relative inline-flex">
      <button
        type="button"
        aria-label="Admin"
        title="Admin"
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="admin-menu"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center justify-center transition-colors hover:text-yellow-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500 ${
          open ? "text-yellow-600" : "text-gray-700"
        }`}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3 5 6v5c0 4.4 3 8.4 7 10 4-1.6 7-5.6 7-10V6l-7-3Z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m9.5 12 1.8 1.8 3.5-3.6" />
        </svg>
      </button>
      {open && (
        <nav
          id="admin-menu"
          aria-label="Admin pages"
          className="absolute right-0 top-full z-50 mt-3 w-56 border border-yellow-500 bg-white py-2 text-left font-sans normal-case tracking-normal shadow-lg"
        >
          <p className="px-4 pb-1 pt-1 text-[10px] font-bold uppercase tracking-[.18em] text-yellow-600">Admin</p>
          {ADMIN_PAGES.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              aria-current={pathname === p.href ? "page" : undefined}
              className="block px-4 py-2 text-sm font-medium text-black hover:bg-yellow-50"
            >
              {p.label}
            </Link>
          ))}
          <div className="my-1 border-t border-gray-100" />
          {ADMIN_ACTIONS.map((a) => (
            <Link key={a.href} href={a.href} className="block px-4 py-2 text-sm font-semibold text-yellow-700 hover:bg-yellow-50">
              {a.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
