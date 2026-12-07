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
import { preloadOnScreen } from "../preload";
import SuggestButton from "./SuggestButton";
import { isTyping } from "../keys";
import { recentSlugs } from "../saved";
import { wordStartsFirst } from "../rank";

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
  const toggleRef = useRef<HTMLButtonElement>(null);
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
      dismiss();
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
  const results =
    searching && fuse
      ? wordStartsFirst(
          fuse.search(q).map((r) => r.item),
          q,
        ).slice(0, MAX_RESULTS)
      : [];
  const recent = open
    ? recentSlugs()
        .filter((slug) => pathname !== `/anime/${slug}`)
        .flatMap((slug) => series.filter((s) => s.slug === slug))
        .slice(0, MAX_RESULTS - 1)
    : [];
  const items = searching ? results : recent;
  const listed = open && (searching ? fuse !== null : recent.length > 0);
  const empty = listed && items.length === 0;

  // Leaving the field only hides the list, so a stray click or Tab doesn't cost the typed query
  function dismiss() {
    setOpen(false);
    setActive(0);
  }

  function close() {
    dismiss();
    setQuery("");
  }

  function go(s: SeriesSummary) {
    close();
    navigate(`/anime/${s.slug}`);
  }

  return (
    // On phones the header is too narrow for the field, so it opens below it
    <div
      ref={wrapRef}
      className="sm:relative"
      onBlur={(e) => {
        if (!wrapRef.current?.contains(e.relatedTarget as Node)) dismiss();
      }}
    >
      <button
        ref={toggleRef}
        type="button"
        onClick={() => (open ? dismiss() : setOpen(true))}
        aria-label={open ? "Close search" : "Search a series"}
        aria-expanded={open}
        aria-controls="header-search-panel"
        className={`flex sm:hidden p-3.25 -m-3.25 hover:text-jump cursor-pointer ${open ? "text-sumi" : "text-ash"}`}
      >
        {open ? <CloseIcon /> : <SearchIcon size={18} />}
      </button>
      <div
        id="header-search-panel"
        className={`${open ? "absolute inset-x-0 top-full bg-paper border-b border-tone px-6 py-3" : "hidden"} sm:block sm:static sm:p-0 sm:border-0 sm:bg-transparent`}
      >
        <label className="group flex items-center gap-2 h-9 px-3 border border-tone focus-within:border-sumi focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-jump sm:w-64 cursor-text transition">
          <span className="text-ash group-focus-within:text-sumi shrink-0">
            <SearchIcon size={14} />
          </span>
          <input
            ref={inputRef}
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                // First clear the query, then close, and never strand the focus on the page body
                if (query) {
                  setQuery("");
                  setActive(0);
                  return;
                }
                close();
                if (matchMedia("(max-width: 639px)").matches) {
                  toggleRef.current?.focus();
                }
              } else if (e.key === "ArrowDown" && items.length) {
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
            aria-expanded={listed && !empty}
            aria-controls="header-search-results"
            aria-activedescendant={
              items[active] ? `header-search-${items[active].slug}` : undefined
            }
            enterKeyHint="go"
            // Under 16px iOS zooms the whole page in when the field gets focus
            className="flex-1 min-w-0 font-body text-base sm:text-sm bg-transparent text-sumi placeholder:text-ash focus:outline-none"
          />
          {!open && (
            <kbd className="hidden sm:block font-mono text-xs leading-none text-ash border border-tone px-1.5 py-1">
              /
            </kbd>
          )}
        </label>

        {empty && (
          <div className="flex justify-between gap-4 mt-2 px-3 py-3 bg-paper border border-sumi font-mono text-xs tracking-wider text-ash sm:absolute sm:inset-x-0 sm:top-full sm:z-40">
            NOTHING FOUND
            <SuggestButton key={q} query={query.trim()} />
          </div>
        )}
        {listed && !empty && (
          <ul
            id="header-search-results"
            role="listbox"
            className="mt-2 bg-paper border border-sumi sm:absolute sm:inset-x-0 sm:top-full sm:z-40"
          >
            {!searching && (
              <li
                role="presentation"
                className="px-3 pt-3 pb-1 font-mono text-xs tracking-wider text-ash"
              >
                RECENT
              </li>
            )}
            {items.map((s, i) => (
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
                  ref={preloadOnScreen(s.slug)}
                  tabIndex={-1}
                  onClick={close}
                  className={`flex items-center gap-3 px-3 py-2 ${i === active ? "text-jump-deep bg-tone/20" : "text-sumi"}`}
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
            ))}
          </ul>
        )}
      </div>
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

function CloseIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <path d="M6 6L18 18M18 6L6 18" />
    </svg>
  );
}
