import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { SeriesSummary } from "../types";
import {
  cachedSeriesList,
  fetchSeriesList,
  prefetchSeriesDetail,
  seededList,
} from "../api";
import { cover } from "../cover";
import { isTyping } from "../keys";
import { recentSlugs } from "../saved";

type FuseModule = typeof import("fuse.js").default;

const MAX_RESULTS = 6;

export default function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [series, setSeries] = useState<SeriesSummary[]>(
    () => cachedSeriesList() ?? seededList() ?? [],
  );
  const [Fuse, setFuse] = useState<FuseModule | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target)) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    let live = true;
    // The seeded list has no aliases, so swap in the full one once it's here
    fetchSeriesList()
      .then((list) => live && setSeries(list))
      .catch(() => {});
    void import("fuse.js").then((m) => live && setFuse(() => m.default));
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current?.contains(e.target as Node)) return;
      setOpen(false);
      setQuery("");
      setActive(0);
    };
    document.addEventListener("pointerdown", onDown);
    return () => {
      live = false;
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const fuse = useMemo(
    () =>
      Fuse
        ? new Fuse(series, {
            keys: ["title", "aliases"],
            threshold: 0.3,
            ignoreLocation: true,
            minMatchCharLength: 2,
          })
        : null,
    [Fuse, series],
  );

  const q = query.trim().toLowerCase();
  const searching = q.length >= 2;
  // Fuse ranks "fr" in Girlfriend as high as in Frieren, so word starts go first
  const wordStart = (s: SeriesSummary) =>
    [s.title, ...s.aliases].some((t) =>
      t
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .some((w) => w.startsWith(q)),
    );
  const results =
    searching && fuse
      ? fuse
          .search(q)
          .map((r) => r.item)
          .sort((a, b) => Number(wordStart(b)) - Number(wordStart(a)))
          .slice(0, MAX_RESULTS)
      : [];
  const recent = open
    ? recentSlugs()
        .filter((slug) => pathname !== `/anime/${slug}`)
        .flatMap((slug) => series.filter((s) => s.slug === slug))
        .slice(0, MAX_RESULTS - 1)
    : [];
  const items = searching ? results : recent;
  const listed = searching ? fuse !== null : recent.length > 0;

  function close() {
    setOpen(false);
    setQuery("");
    setActive(0);
  }

  function go(s: SeriesSummary) {
    close();
    navigate(`/anime/${s.slug}`);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search a series"
        title="Search (/)"
        className="text-ash hover:text-jump cursor-pointer"
      >
        <SearchIcon size={18} />
      </button>
    );
  }

  return (
    <div
      ref={wrapRef}
      className="absolute inset-x-0 top-full bg-paper border-b border-tone px-6 py-3 sm:p-0 sm:border-0 sm:bg-transparent sm:relative"
    >
      <label className="flex items-center gap-2 h-9 px-3 border border-sumi sm:w-72 cursor-text">
        <span className="text-sumi shrink-0">
          <SearchIcon size={14} />
        </span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
            else if (e.key === "ArrowDown" && items.length) {
              e.preventDefault();
              setActive((a) => (a + 1) % items.length);
            } else if (e.key === "ArrowUp" && items.length) {
              e.preventDefault();
              setActive((a) => (a - 1 + items.length) % items.length);
            } else if (e.key === "Enter" && items[active]) {
              go(items[active]);
            }
          }}
          placeholder="Search a series"
          aria-label="Search a series"
          role="combobox"
          aria-expanded={listed}
          aria-controls="header-search-results"
          aria-activedescendant={
            items[active] ? `header-search-${items[active].slug}` : undefined
          }
          enterKeyHint="go"
          className="flex-1 min-w-0 font-body text-sm bg-transparent text-sumi placeholder:text-ash focus:outline-none"
        />
      </label>

      {listed && (
        <ul
          id="header-search-results"
          role="listbox"
          className="mt-2 bg-paper border border-sumi sm:absolute sm:inset-x-0 sm:top-full sm:z-40"
        >
          {!searching && (
            <li
              role="presentation"
              className="px-3 pt-3 pb-1 font-mono text-xs tracking-widest text-ash"
            >
              RECENT
            </li>
          )}
          {items.length === 0 ? (
            <li className="px-3 py-3 font-mono text-xs tracking-widest text-ash">
              NOTHING FOUND
            </li>
          ) : (
            items.map((s, i) => (
              <li
                key={s.slug}
                id={`header-search-${s.slug}`}
                role="option"
                aria-selected={i === active}
                onPointerEnter={() => {
                  setActive(i);
                  prefetchSeriesDetail(s.slug);
                }}
              >
                <Link
                  to={`/anime/${s.slug}`}
                  tabIndex={-1}
                  onClick={close}
                  className={`flex items-center gap-3 px-3 py-2 ${i === active ? "text-jump" : "text-sumi"}`}
                >
                  <div className="w-8 aspect-2/3 shrink-0 bg-tone/30">
                    {s.coverUrl && (
                      <img
                        {...cover(s.coverUrl, [64], "32px")}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <span className="font-body text-sm leading-snug line-clamp-2">
                    {s.title}
                  </span>
                </Link>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

function SearchIcon({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </svg>
  );
}
