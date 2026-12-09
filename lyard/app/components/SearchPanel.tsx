"use client";

// Header search. The magnifier opens a panel over the current page (full screen on
// phones): results appear as you type, grouped into Products, Pages and FAQ.
// A product opens its popup right here, a page result navigates, and an FAQ result
// shows its answer in place. Arrow keys + Enter work; Escape or a click outside closes.

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CustomizeModal from "./Customizemodal";
import { useCatalog } from "@/lib/catelog/useCatalog";
import { searchItems, type SearchItem } from "@/lib/Search/search";
import { getSearchItems } from "@/lib/Search/Searchindex";
import type { CatalogProduct } from "@/lib/catelog/data";

const SUGGESTIONS = ["Oreo", "Lemonade", "Bundle", "Event order", "Delivery", "Allergens", "Wholesale"];
const GROUPS: { kind: NonNullable<SearchItem["kind"]>; title: string; max: number }[] = [
  { kind: "product", title: "Products", max: 8 },
  { kind: "page", title: "Pages", max: 5 },
  { kind: "faq", title: "FAQ", max: 5 },
];
const money = (n: number) => `$${n.toFixed(2)}`;

/** The search everyone uses: live catalog + pages + FAQ, grouped. */
export function useSiteSearch(query: string) {
  const catalog = useCatalog();
  const items = useMemo(() => getSearchItems(catalog), [catalog]);
  const groups = useMemo(() => {
    const found = searchItems(items, query);
    return GROUPS.map((g) => ({ ...g, items: found.filter((i) => i.kind === g.kind).slice(0, g.max) })).filter((g) => g.items.length > 0);
  }, [items, query]);
  return { catalog, groups };
}

/** Grouped result list, shared by the panel and the /Search page. */
export function SearchResultGroups({
  query,
  groups,
  active = -1,
  openFaq,
  onPick,
  optionId,
  onSuggestion,
}: {
  query: string;
  groups: ReturnType<typeof useSiteSearch>["groups"];
  active?: number;
  openFaq: string | null;
  onPick: (item: SearchItem) => void;
  optionId?: (i: number) => string;
  onSuggestion: (text: string) => void;
}) {
  if (!query.trim()) {
    return (
      <div className="px-5 py-4">
        <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Try</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => onSuggestion(s)} className="rounded-full border border-zinc-200 px-3 py-1 text-sm text-black hover:bg-yellow-50">
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (groups.length === 0) {
    return (
      <div className="px-5 py-6 text-sm text-zinc-600" role="status">
        <p>
          No results for “<span className="font-semibold text-black">{query.trim()}</span>”. Check the spelling or try one of these:
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => onSuggestion(s)} className="rounded-full border border-zinc-200 px-3 py-1 text-sm text-black hover:bg-yellow-50">
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Position of each group's first row in the keyboard order
  const starts = groups.map((_, g) => groups.slice(0, g).reduce((n, x) => n + x.items.length, 0));
  return (
    <div className="py-2">
      {groups.map((group, g) => (
        <section key={group.kind} aria-label={group.title}>
          <h3 className="px-5 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[.16em] text-yellow-700">{group.title}</h3>
          <ul role="presentation">
            {group.items.map((item, n) => {
              const i = starts[g] + n;
              const isActive = i === active;
              return (
                <li key={item.id} role="presentation">
                  <button
                    type="button"
                    id={optionId?.(i)}
                    role="option"
                    aria-selected={isActive}
                    onClick={() => onPick(item)}
                    className={`flex w-full items-center gap-3 px-5 py-2.5 text-left hover:bg-yellow-50 ${isActive ? "bg-yellow-50" : ""}`}
                  >
                    {item.kind === "product" &&
                      (item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.imageUrl} alt="" className="h-11 w-11 shrink-0 rounded object-cover" />
                      ) : (
                        <span className="h-11 w-11 shrink-0 rounded bg-zinc-100" />
                      ))}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-black">{item.name}</span>
                      <span className="block truncate text-xs text-zinc-500">
                        {item.kind === "product" ? `${item.category}${item.tag ? ` · ${item.tag}` : ""}` : item.kind === "faq" ? "Question" : item.description}
                      </span>
                    </span>
                    {item.kind === "product" && item.price !== undefined && (
                      <span className="shrink-0 text-sm font-semibold text-black">{money(item.price)}</span>
                    )}
                    {item.kind === "faq" && <span className="shrink-0 text-zinc-500" aria-hidden="true">{openFaq === item.id ? "▾" : "▸"}</span>}
                  </button>
                  {item.kind === "faq" && openFaq === item.id && (
                    <div className="mx-5 mb-2 rounded border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
                      <p>{item.answer}</p>
                      {item.href && (
                        <Link href={item.href} className="mt-2 inline-block font-semibold text-yellow-700 underline">
                          Go to the page →
                        </Link>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function SearchPanel() {
  const router = useRouter();
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [query, setQuery] = useState(""); // the debounced text
  const [active, setActive] = useState(-1);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { catalog, groups } = useSiteSearch(query);
  const flat = groups.flatMap((g) => g.items);

  // Results follow the typing after a short pause
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(text);
      setActive(-1);
    }, 150);
    return () => clearTimeout(t);
  }, [text]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function pick(item: SearchItem) {
    if (item.kind === "faq") {
      setOpenFaq((id) => (id === item.id ? null : item.id));
      return;
    }
    if (item.kind === "product") {
      const p = catalog.find((c) => c.productID === item.productID);
      if (p) {
        setOpen(false);
        setProduct(p); // its popup opens right here
        return;
      }
    }
    setOpen(false);
    router.push(item.href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flat.length) setActive((a) => (a + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length) setActive((a) => (a <= 0 ? flat.length - 1 : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = flat[active] ?? flat[0];
      if (item) pick(item);
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Search"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center text-gray-700 transition-colors hover:text-yellow-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-500"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-[70] bg-black/50 sm:px-4 sm:pt-20" onMouseDown={close} role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search LÄYRD"
            onMouseDown={(e) => e.stopPropagation()}
            className="mx-auto flex h-full w-full flex-col overflow-hidden bg-white font-sans shadow-2xl sm:h-auto sm:max-h-[75vh] sm:max-w-2xl sm:rounded-lg sm:border sm:border-yellow-500"
          >
            <div className="flex items-center gap-3 border-b border-zinc-200 px-5 py-3">
              <svg className="h-5 w-5 shrink-0 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search cakes, drinks, bundles, help…"
                aria-label="Search LÄYRD"
                role="combobox"
                aria-expanded={flat.length > 0}
                aria-controls={`${uid}-results`}
                aria-activedescendant={active >= 0 ? `${uid}-opt-${active}` : undefined}
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-1 text-base text-black outline-none placeholder:text-zinc-500"
              />
              <button type="button" onClick={close} className="text-sm font-semibold text-zinc-600 hover:text-black">
                Close
              </button>
            </div>
            <div id={`${uid}-results`} role="listbox" aria-label="Search results" className="min-h-0 flex-1 overflow-y-auto">
              <SearchResultGroups
                query={query}
                groups={groups}
                active={active}
                openFaq={openFaq}
                onPick={pick}
                optionId={(i) => `${uid}-opt-${i}`}
                onSuggestion={(s) => {
                  setText(s);
                  setQuery(s);
                  inputRef.current?.focus();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {product && <CustomizeModal product={product} breadcrumb="Search" onClose={() => setProduct(null)} />}
    </>
  );
}
