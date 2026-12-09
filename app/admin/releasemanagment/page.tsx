'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ui, showPlaceholder, PHOTO_PLACEHOLDER } from '../adminStyles';
import { send, useApi } from '../adminApi';

// Drops are saved in Firestore "releases" through /api/admin/releases.
type Release = {
    id: string;
    name: string;
    imageUrl: string;
    date: string; // "YYYY-MM-DD"
    sizes: { size: string; units: number }[];
    note?: string;
    distribution: string[];
    marketing: string[];
};

const DISTRIBUTION_OPTIONS = ["Online Store", "Wholesale", "Store Branch"];
const MARKETING_OPTIONS = ["Newsletter", "Text SMS", "Instagram"];

// Shown until the first real drop is saved, so the page isn't empty.
const EXAMPLE_RELEASES: Release[] = [
    {
        id: "example-1",
        name: "Fruit Salad",
        imageUrl: "/images/fruit salad.jpg",
        date: "2026-07-09",
        sizes: [
            { size: "50ml", units: 500 },
            { size: "100ml", units: 500 },
            { size: "150ml", units: 250 },
        ],
        distribution: [],
        marketing: [],
    },
    {
        id: "example-2",
        name: "Pistachio Tiramisu",
        imageUrl: "/images/pistachio tiramisu.jpg",
        date: "2026-08-01",
        sizes: [
            { size: "50ml", units: 500 },
            { size: "100ml", units: 500 },
            { size: "150ml", units: 250 },
        ],
        distribution: ["Online Store", "Wholesale"],
        marketing: ["Newsletter", "Text SMS", "Instagram"],
    },
    {
        id: "example-3",
        name: "Triple Espresso",
        imageUrl: "/images/triple espresso.jpg",
        date: "2026-08-19",
        sizes: [],
        note: "Made on demand, based off customer preference",
        distribution: ["Online Store"],
        marketing: ["Newsletter", "Text SMS", "Instagram"],
    },
    {
        id: "example-4",
        name: "Ube Coconut",
        imageUrl: "/images/ube coconut.jpg",
        date: "2026-09-01",
        sizes: [
            { size: "50ml", units: 500 },
            { size: "100ml", units: 500 },
            { size: "150ml", units: 250 },
        ],
        distribution: ["Online Store", "Wholesale"],
        marketing: ["Newsletter", "Text SMS", "Instagram"],
    },
];

// "2026-07-09" -> a Date. Built from its parts so time zones can't shift the day.
function toDate(iso: string) {
    const [year, month, day] = iso.split("-").map(Number);
    return new Date(year, month - 1, day);
}

// Days until the drop, as the badge shows it.
function status(iso: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.round((toDate(iso).getTime() - today.getTime()) / 86_400_000);
    if (days <= 0) return { released: true, badge: "RELEASED" };
    return { released: false, badge: days === 1 ? "TOMORROW" : `${days} DAYS TO GO` };
}

// The two months the calendars show: from the next upcoming drop, or this month.
function calendarMonths(releases: Release[]) {
    const next = releases
        .filter((r) => !status(r.date).released)
        .map((r) => toDate(r.date))
        .sort((a, b) => a.getTime() - b.getTime())[0];
    const start = next ?? new Date();
    const first = { year: start.getFullYear(), month: start.getMonth() };
    const second = first.month === 11 ? { year: first.year + 1, month: 0 } : { year: first.year, month: first.month + 1 };
    return [first, second];
}

// Add the value if it's missing, remove it if it's there
function toggleIn(list: string[], value: string) {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

// Which days of a given month have a release on them?
function releaseDaysIn(releases: Release[], year: number, month: number) {
    return releases
        .map((r) => toDate(r.date))
        .filter((d) => d.getFullYear() === year && d.getMonth() === month)
        .map((d) => d.getDate());
}

/* ---------- Reusable month calendar ---------- */

type MonthCalendarProps = {
    year: number;
    month: number; // 0 = January ... 11 = December
    highlightedDays: number[];
};

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function MonthCalendar({ year, month, highlightedDays }: MonthCalendarProps) {
    const title = new Date(year, month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const firstWeekday = new Date(year, month, 1).getDay(); // 0 = Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (number | null)[] = [
        ...Array(firstWeekday).fill(null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];

    return (
        <div className={ui.card}>
            <p className="mb-3 text-sm font-bold">{title}</p>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {WEEKDAYS.map((d) => (
                    <p key={d} className="py-1 font-semibold text-[var(--a-faint)]">{d}</p>
                ))}
                {cells.map((day, index) => (
                    <p key={index} className="flex h-8 items-center justify-center">
                        {day !== null && highlightedDays.includes(day) ? (
                            <mark className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--a-gold)] font-bold text-black">{day}</mark>
                        ) : (
                            <span className="text-[var(--a-text-2)]">{day}</span>
                        )}
                    </p>
                ))}
            </div>
        </div>
    );
}

/* ---------- The page ---------- */

export default function ReleaseManagementPage() {
    const { data, error, loading, reload } = useApi<{ releases: Release[] }>("/api/admin/releases");
    const saved = data?.releases ?? [];
    const showingExamples = !loading && !error && saved.length === 0;
    // Checkbox changes show straight away; saved drops are also sent to the server.
    const [edits, setEdits] = useState<Record<string, Partial<Release>>>({});
    const releases = (showingExamples ? EXAMPLE_RELEASES : saved).map((r) => ({ ...r, ...edits[r.id] }));
    const [showNewDrop, setShowNewDrop] = useState(false);
    const [draft, setDraft] = useState({ name: "", date: "", note: "" });
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

    // "+ NEW DROP": save it, then reload the list.
    async function addDrop(e: FormEvent) {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
            await send("/api/admin/releases", "POST", { name: draft.name, date: draft.date, note: draft.note });
            setMessage({ ok: true, text: `${draft.name.trim()} added.` });
            setDraft({ name: "", date: "", note: "" });
            setShowNewDrop(false);
            reload();
        } catch (err) {
            setMessage({ ok: false, text: (err as Error).message });
        } finally {
            setBusy(false);
        }
    }

    async function removeDrop(release: Release) {
        if (!window.confirm(`Remove the ${release.name} drop?`)) return;
        setMessage(null);
        try {
            await send(`/api/admin/releases?id=${encodeURIComponent(release.id)}`, "DELETE");
            setMessage({ ok: true, text: `${release.name} removed.` });
            reload();
        } catch (err) {
            setMessage({ ok: false, text: (err as Error).message });
        }
    }

    function toggle(release: Release, field: "distribution" | "marketing", option: string) {
        const next = toggleIn(release[field], option);
        setEdits((prev) => ({ ...prev, [release.id]: { ...prev[release.id], [field]: next } }));
        if (release.id.startsWith("example-")) return;
        send("/api/admin/releases", "PATCH", { id: release.id, [field]: next }).catch((err: Error) =>
            setMessage({ ok: false, text: err.message })
        );
    }

    const [firstMonth, secondMonth] = calendarMonths(releases);

    return (
        <div className={ui.page}>
            {/* Header */}
            <div className={ui.pageHeader}>
                <div>
                    <p className={ui.breadcrumb}>
                        <Link href="/admin/productmanagement" className={ui.breadcrumbLink}>Products</Link> &gt; Upcoming Releases
                    </p>
                    <h1 className={ui.h1}>Upcoming Releases</h1>
                </div>
                <button type="button" className={ui.btn} onClick={() => setShowNewDrop((open) => !open)} aria-expanded={showNewDrop}>
                    {showNewDrop ? "CANCEL" : "+ NEW DROP"}
                </button>
            </div>

            {showNewDrop && (
                <form onSubmit={addDrop} className={`${ui.card} mb-5 grid gap-3 sm:grid-cols-[1fr_180px_1fr_auto] sm:items-end`}>
                    <label className="block">
                        <span className={ui.label}>Flavour name</span>
                        <input className={ui.input} required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Mango Sticky Rice" />
                    </label>
                    <label className="block">
                        <span className={ui.label}>Drop date</span>
                        <input className={ui.input} type="date" required value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
                    </label>
                    <label className="block">
                        <span className={ui.label}>Note (optional)</span>
                        <input className={ui.input} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} placeholder="e.g. Made on demand" />
                    </label>
                    <button type="submit" className={ui.btn} disabled={busy}>{busy ? "SAVING…" : "ADD DROP"}</button>
                </form>
            )}

            {message && <p role="status" className={`text-sm ${message.ok ? "text-[var(--a-gold)]" : "text-[var(--a-danger)]"}`}>{message.text}</p>}
            {loading && <p role="status" className="text-sm text-[var(--a-muted)]">Loading drops…</p>}
            {error && (
                <p role="alert" className="text-sm text-[var(--a-danger)]">
                    {error} <button type="button" className={ui.btnSmall} onClick={reload}>Try again</button>
                </p>
            )}
            {showingExamples && (
                <p className="text-sm text-[var(--a-muted)]">These are example drops. Add your first one with + NEW DROP and your own drops will show here instead.</p>
            )}

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
                {/* Release list */}
                <div className="min-w-0 space-y-4">
                    {releases.map((release) => {
                        const { released, badge } = status(release.date);
                        return (
                        <article key={release.id} className={`${ui.card} grid gap-4 sm:grid-cols-[120px_minmax(0,1fr)]`}>
                            <div className="relative">
                                <img src={release.imageUrl || PHOTO_PLACEHOLDER} alt={release.name} className="aspect-square w-full rounded-lg object-cover" onError={showPlaceholder} />
                                <p className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${released ? "bg-emerald-600 text-white" : "bg-[var(--a-gold)] text-black"}`}>{badge}</p>
                            </div>

                            <div className="min-w-0 space-y-3">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="text-xl font-medium uppercase tracking-[.18em] text-[var(--a-text)]">{release.name}</h2>
                                {release.sizes.map((s) => (
                                    <p key={s.size} className="text-sm text-[var(--a-muted)]">
                                        {s.size} - {s.units} units
                                    </p>
                                ))}
                                {release.note && <p className="text-sm italic text-[var(--a-muted)]">{release.note}</p>}
                            </div>

                            <div className="text-right text-sm uppercase tracking-[.12em]">
                                <p className="text-base font-medium text-[var(--a-text)]">
                                    {toDate(release.date).toLocaleDateString("en-US", {
                                        weekday: "long",
                                        month: "short",
                                        day: "2-digit",
                                        year: "numeric",
                                    })}
                                </p>
                                <p className="text-base text-[var(--a-text)]">12:00 AM</p>
                                {!release.id.startsWith("example-") && (
                                    <button type="button" className={`${ui.btnDanger} mt-1`} onClick={() => removeDrop(release)}>Remove</button>
                                )}
                            </div>
                            </div>

                            {!released && (
                                <div className="grid gap-3 border-t border-[var(--a-border)] pt-3 sm:grid-cols-2">
                                    <div>
                                        <p className={`${ui.label} mb-1`}>Distribution</p>
                                        {DISTRIBUTION_OPTIONS.map((option) => (
                                            <label key={option} className="flex items-center gap-2 py-0.5 text-sm">
                                                <input
                                                    type="checkbox"
                                                    className={ui.checkbox}
                                                    checked={release.distribution.includes(option)}
                                                    onChange={() => toggle(release, "distribution", option)}
                                                />
                                                <span>{option}</span>
                                            </label>
                                        ))}
                                    </div>

                                    <div>
                                        <p className={`${ui.label} mb-1`}>Marketing</p>
                                        {MARKETING_OPTIONS.map((option) => (
                                            <label key={option} className="flex items-center gap-2 py-0.5 text-sm">
                                                <input
                                                    type="checkbox"
                                                    className={ui.checkbox}
                                                    checked={release.marketing.includes(option)}
                                                    onChange={() => toggle(release, "marketing", option)}
                                                />
                                                <span>{option}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                            </div>
                        </article>
                        );
                    })}
                </div>

                {/* Calendars */}
                <div className="space-y-4 xl:sticky xl:top-5 xl:self-start">
                    {[firstMonth, secondMonth].map(({ year, month }) => (
                        <MonthCalendar key={`${year}-${month}`} year={year} month={month} highlightedDays={releaseDaysIn(releases, year, month)} />
                    ))}
                </div>
            </div>
        </div>
    );
}