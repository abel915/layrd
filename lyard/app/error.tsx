"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ROUTES } from "@/lib/Routes/Routes";

// Shown when a page crashes, instead of a blank or technical screen.
// Same look as not-found.tsx. (Header is left out on purpose: it may be what broke.)
export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      style={{
        minHeight: "70vh",
        display: "grid",
        placeContent: "center",
        gap: "1rem",
        padding: "3rem 1rem",
        textAlign: "center",
        fontFamily: "Montserrat, system-ui, sans-serif",
        color: "var(--c-ink-2)",
        background: "var(--c-paper)",
      }}
    >
      <p style={{ margin: 0, fontSize: "1.8rem", fontWeight: 800, letterSpacing: "0.2em", fontFamily: "serif" }}>LÄYRD</p>
      <h1 style={{ margin: 0, fontSize: "clamp(1.4rem, 4vw, 2.2rem)", letterSpacing: "0.12em" }}>SOMETHING WENT WRONG</h1>
      <p style={{ margin: 0, color: "var(--c-muted)", maxWidth: 460 }}>
        Sorry, this page hit a problem. Try again, or head back to the shop.
      </p>
      {error.digest && <p style={{ margin: 0, color: "var(--c-faint)", fontSize: "0.75rem" }}>Reference: {error.digest}</p>}
      <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap", marginTop: "0.5rem" }}>
        <button
          type="button"
          onClick={() => retry()}
          style={{ padding: "0.7rem 1.4rem", background: "#000", color: "#fff", border: "none", fontWeight: 600, cursor: "pointer" }}
        >
          TRY AGAIN
        </button>
        <Link
          href={ROUTES.main}
          style={{ padding: "0.7rem 1.4rem", border: "1px solid var(--c-ink)", color: "var(--c-ink)", textDecoration: "none", fontWeight: 600 }}
        >
          BACK TO THE SHOP
        </Link>
      </div>
    </main>
  );
}
