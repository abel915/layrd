"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "../components/Header";
import Footer from "../components/Footer";
import styles from "./search.module.css";
import type { SearchItem } from "@/lib/Search/search";
import type { CatalogProduct } from "@/lib/catelog/data";
import CustomizeModal from "../components/Customizemodal";
import { SearchResultGroups, useSiteSearch } from "../components/SearchPanel";
import { ROUTES } from "@/lib/Routes/Routes";

function SearchForm({ initial }: { initial: string }) {
  const router = useRouter();

  return (
    <form
      role="search"
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        const value = new FormData(e.currentTarget).get("q");
        const q = typeof value === "string" ? value.trim() : "";
        router.push(q ? `${ROUTES.search}?q=${encodeURIComponent(q)}` : ROUTES.search);
      }}
    >
      <label htmlFor="search-q" className={styles.srOnly}>
        Search the store
      </label>
      <input
        id="search-q"
        name="q"
        type="search"
        className={styles.input}
        placeholder="Search cakes, drinks, bundles, help…"
        defaultValue={initial}
        autoComplete="off"
      />
      <button type="submit" className={styles.go}>
        Search
      </button>
    </form>
  );
}

export default function SearchResults() {
  const params = useSearchParams();
  const router = useRouter();
  const q = (params.get("q") ?? "").trim();
  // Same search as the header panel: every product, page and FAQ answer
  const { catalog, groups } = useSiteSearch(q);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [product, setProduct] = useState<CatalogProduct | null>(null);

  const pick = (item: SearchItem) => {
    if (item.kind === "faq") return setOpenFaq((id) => (id === item.id ? null : item.id));
    const p = item.kind === "product" ? catalog.find((c) => c.productID === item.productID) : undefined;
    if (p) return setProduct(p);
    router.push(item.href);
  };

  return (
    <>
      <Header />

      <main className={styles.page}>
        <h1 className={styles.title}>Search</h1>

        {/* key makes the box reset when the address changes */}
        <SearchForm key={q} initial={q} />

        {q !== "" && (
          <p className={styles.count} role="status">
            {total} {total === 1 ? "result" : "results"} for “{q}”
          </p>
        )}
        <SearchResultGroups
          query={q}
          groups={groups}
          openFaq={openFaq}
          onPick={pick}
          onSuggestion={(text) => router.push(`${ROUTES.search}?q=${encodeURIComponent(text)}`)}
        />
      </main>

      {product && <CustomizeModal product={product} breadcrumb="Search" onClose={() => setProduct(null)} />}
      <Footer />
    </>
  );
}
