import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import type { SeriesSummary } from "../types";
import {
  cachedSeriesList,
  fetchSeriesList,
  prefetchSeriesDetail,
  seededList,
} from "../api";
import { cover, warmCover } from "../cover";
import { preloadOnScreen } from "../preload";
import { useSeo } from "../useSeo";
import { saveScroll, savedScroll } from "../scroll";

// Five per row from 1024px up, three from 640px, two below
const COVER_SIZES = "(min-width: 1024px) 210px, (min-width: 640px) 33vw, 45vw";

// Divisible by two, three and five, so every page ends on a full row
const PER_PAGE = 30;

const SORTS = [
  { id: "popular", label: "POPULAR" },
  { id: "az", label: "A–Z" },
  { id: "longest", label: "LONGEST" },
] as const;

type Sort = (typeof SORTS)[number]["id"];

const TYPES = [
  { id: "all", label: "ALL" },
  { id: "manga", label: "MANGA" },
  { id: "novel", label: "NOVEL" },
] as const;

type SourceFilter = (typeof TYPES)[number]["id"];

const isNovel = (s: SeriesSummary) => s.sourceType === "light_novel";

// Caught up wins, since then there is nothing left to read either way
function tag(s: SeriesSummary, all: SeriesSummary[]) {
  const source = s.sourceType === "light_novel" ? "NOVEL" : "MANGA";
  if (s.caughtUp) return { label: "ANIME CAUGHT UP", loud: false };
  const next = all.find((n) => n.slug === s.continuedBy);
  if (next) {
    // Naruto Shippuden becomes just Shippuden, so the tag fits on a phone
    const name = next.title.startsWith(`${s.title} `)
      ? next.title.slice(s.title.length + 1)
      : next.title;
    return { label: `NEXT: ${name.toUpperCase()}`, loud: false };
  }
  return { label: `${source} IS AHEAD`, loud: true };
}

function size(s: SeriesSummary) {
  if (s.sourceType === "light_novel") {
    if (s.publicationStatus !== "FINISHED" || !s.totalVolumes) return "Ongoing";
    return `${s.totalVolumes} volumes`;
  }
  if (s.publicationStatus !== "FINISHED" || !s.totalChapters) return "Ongoing";
  const vol = s.totalVolumes ? ` ·\u00a0${s.totalVolumes} vol` : "";
  return `${s.totalChapters} chapters${vol}`;
}

export default function BrowsePage() {
  useSeo({
    title: "All series on pickup",
    description:
      "Every series pickup covers. Find the anime you finished and get the exact manga chapter and volume to continue from.",
    canonical: "/browse",
  });

  // Start with the list the page came with, then refresh it for real visitors
  const [series, setSeries] = useState<SeriesSummary[]>(
    () => cachedSeriesList() ?? seededList() ?? [],
  );

  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetchSeriesList()
      .then(setSeries)
      .catch(() => setFailed(true));
  }, []);
  const retry = () => {
    setFailed(false);
    fetchSeriesList()
      .then(setSeries)
      .catch(() => setFailed(true));
  };

  const { key: historyKey } = useLocation();
  const ready = series.length > 0;

  // Wait for the cards, an empty page is too short to scroll that far
  useEffect(() => {
    if (!ready) return;
    const y = savedScroll(historyKey);
    if (y > 0) window.scrollTo(0, y);
  }, [ready, historyKey]);

  const [params, setParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(false);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [menuOpen]);
  const sort: Sort =
    SORTS.find((s) => s.id === params.get("sort"))?.id ?? "popular";
  const type: SourceFilter =
    TYPES.find((t) => t.id === params.get("type"))?.id ?? "all";
  const shown =
    type === "all"
      ? series
      : series.filter((s) => isNovel(s) === (type === "novel"));
  // Light novels have no chapter count, so they go by volumes
  const length = (s: SeriesSummary) =>
    s.publicationStatus !== "FINISHED"
      ? 0
      : ((isNovel(s) ? s.totalVolumes : s.totalChapters) ?? 0);
  // Chapters and volumes don't compare, so under ALL finished novels follow finished manga
  const group = (s: SeriesSummary) => (!length(s) ? 2 : isNovel(s) ? 1 : 0);
  const sorted =
    sort === "az"
      ? [...shown].sort((a, b) => a.title.localeCompare(b.title))
      : sort === "longest"
        ? // Ongoing series have no final count yet, so they go last
          [...shown].sort(
            (a, b) => group(a) - group(b) || length(b) - length(a),
          )
        : shown;

  // A last page of a few cards looks broken, so they join the page before
  const pages = Math.max(
    1,
    Math.floor(sorted.length / PER_PAGE) +
      (sorted.length % PER_PAGE >= 5 ? 1 : 0),
  );
  const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), pages);
  const pageSlice = (n: number) =>
    sorted.slice((n - 1) * PER_PAGE, n === pages ? undefined : n * PER_PAGE);
  const visible = pageSlice(page);
  const first = (page - 1) * PER_PAGE + 1;

  const coversOf = (n: number) =>
    pageSlice(n).flatMap((s) => (s.coverUrl ? [s.coverUrl] : []));
  const warmPage = (n: number) =>
    coversOf(n).forEach((url) => warmCover(url, [300, 600], COVER_SIZES));

  // A string, so the effect only reruns when the next page really changes
  const nextCovers = page < pages ? coversOf(page + 1).join(" ") : "";
  useEffect(() => {
    if (!nextCovers) return;
    // Give the current page's own covers a head start
    const id = setTimeout(() => {
      nextCovers
        .split(" ")
        .forEach((url) => warmCover(url, [300, 600], COVER_SIZES));
    }, 1500);
    return () => clearTimeout(id);
  }, [nextCovers]);

  // Page 1 and the default sort stay out of the URL, so the plain /browse is the page itself
  const go = (next: { sort?: Sort; type?: SourceFilter; page?: number }) => {
    const nextSort = next.sort ?? sort;
    const nextType = next.type ?? type;
    const nextPage = next.page ?? 1;
    if (nextSort === sort && nextType === type && nextPage === page) {
      window.scrollTo(0, 0);
      return;
    }
    const search = new URLSearchParams();
    if (nextType !== "all") search.set("type", nextType);
    if (nextSort !== "popular") search.set("sort", nextSort);
    if (nextPage > 1) search.set("page", String(nextPage));
    toTop.current = true;
    setParams(search);
  };

  // Jumping up before the new page has rendered flashes the old page's covers for a frame
  const toTop = useRef(false);
  useLayoutEffect(() => {
    if (!toTop.current) return;
    toTop.current = false;
    window.scrollTo(0, 0);
    // The page buttons sit at the bottom, so focus would stay down there after the jump
    if (focusHeading.current) {
      focusHeading.current = false;
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [page, sort, type]);

  const menuItems = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>("li button") ?? [],
    );
  const arrows = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!menuOpen) {
      setMenuOpen(true);
      return;
    }
    const items = menuItems();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const step = e.key === "ArrowDown" ? 1 : -1;
    const next = at < 0 ? (step > 0 ? 0 : items.length - 1) : at + step;
    items[(next + items.length) % items.length]?.focus();
  };
  const toPage = (n: number) => {
    focusHeading.current = n !== page;
    go({ page: n });
  };

  return (
    <main className="max-w-6xl mx-auto px-6 pt-12 pb-0">
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-title text-sumi outline-none"
          >
            Library
          </h1>
          <p className="font-mono text-xs tracking-wider text-ash mt-3">
            {ready ? (
              <>
                {shown.length} SERIES,{" "}
                {type === "novel"
                  ? "VOLUME BY VOLUME"
                  : type === "manga"
                    ? "CHAPTER BY CHAPTER"
                    : "BY CHAPTER OR VOLUME"}
              </>
            ) : (
              <span className="invisible">LOADING</span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <div className="flex gap-5">
            {TYPES.map((t) => (
              <button
                key={t.id}
                onClick={() => go({ type: t.id })}
                aria-pressed={type === t.id}
                className={`relative after:absolute after:-inset-x-2 after:-inset-y-3 font-mono text-xs tracking-wider pb-1 border-b-2 cursor-pointer transition ${
                  type === t.id
                    ? "border-jump text-sumi"
                    : "border-transparent text-ash hover:text-jump-deep"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div
            ref={menuRef}
            onKeyDown={arrows}
            onBlur={(e) => {
              if (!menuRef.current?.contains(e.relatedTarget as Node))
                setMenuOpen(false);
            }}
            // On phones the button moves around as the row wraps, so the menu spans the whole row
            className="sm:relative"
          >
            <button
              ref={triggerRef}
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="sort-menu"
              className="relative after:absolute after:-inset-x-2 after:-inset-y-3 font-mono text-xs tracking-wider pb-1 border-b-2 border-transparent text-ash hover:text-jump-deep cursor-pointer"
            >
              SORT:{" "}
              {/* Every label sits in the same cell, so the button keeps the widest one's width */}
              <span className="inline-grid text-left text-sumi">
                {SORTS.map((x) => (
                  <span
                    key={x.id}
                    className={`col-start-1 row-start-1 ${x.id === sort ? "" : "invisible"}`}
                  >
                    {x.label}
                  </span>
                ))}
              </span>{" "}
              <span aria-hidden="true">▾</span>
            </button>
            {menuOpen && (
              <ul
                id="sort-menu"
                className="absolute inset-x-0 sm:left-auto sm:right-0 top-full mt-2 z-20 bg-paper border border-sumi sm:w-56"
              >
                {SORTS.map((x) => (
                  <li key={x.id}>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        go({ sort: x.id });
                        triggerRef.current?.focus({ preventScroll: true });
                      }}
                      className={`w-full text-left px-3 py-2 cursor-pointer hover:text-jump-deep ${sort === x.id ? "text-sumi" : "text-ash"}`}
                    >
                      <span className="font-mono text-xs tracking-wider">
                        {x.label}
                        {sort === x.id && " ✓"}
                      </span>
                      {x.id === "longest" && (
                        <span className="block font-body text-xs text-ash mt-0.5">
                          Finished first, by{" "}
                          {type === "novel"
                            ? "volumes"
                            : type === "manga"
                              ? "chapters"
                              : "chapters, then novels by volumes"}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {failed && !ready && (
        <div className="mt-10">
          <p className="font-body text-base text-sumi/70">
            Couldn't load the list.
          </p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 font-mono text-xs tracking-wider text-sumi hover:text-jump-deep cursor-pointer"
          >
            TRY AGAIN →
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-10 mt-10">
        {!ready &&
          !failed &&
          Array.from({ length: 10 }, (_, i) => (
            <div key={i} aria-hidden="true">
              <div className="aspect-2/3 bg-tone/20" />
              <div className="h-3 w-3/4 bg-tone/20 mt-3" />
            </div>
          ))}
        {visible.map((s, i) => (
          <Link
            key={s.slug}
            to={`/anime/${s.slug}`}
            ref={preloadOnScreen(s.slug)}
            onPointerEnter={() => prefetchSeriesDetail(s.slug)}
            onFocus={() => prefetchSeriesDetail(s.slug)}
            onClick={() => saveScroll(historyKey)}
            className="group flex flex-col"
          >
            <div className="spine relative aspect-2/3 bg-tone/30 overflow-hidden ring-1 ring-transparent group-hover:ring-sumi transition duration-200 group-hover:-translate-y-1">
              {s.coverUrl && (
                <img
                  {...cover(s.coverUrl, [300, 600], COVER_SIZES)}
                  alt=""
                  loading={i < 5 ? "eager" : "lazy"}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <p className="font-body text-sm text-sumi group-hover:text-jump-deep mt-3 leading-normal">
              {s.title}
            </p>
            {s.titleNative && (
              <p
                lang={/[\uac00-\ud7af]/.test(s.titleNative) ? "ko" : "ja"}
                className="font-jp text-xs text-ash mt-0.5 truncate"
              >
                {s.titleNative}
              </p>
            )}
            <div className="font-mono text-xs text-ash mt-2 space-y-0.5 tabular-nums">
              {s.adaptationCount != null && (
                <p>
                  {s.adaptationCount}{" "}
                  {s.adaptationCount === 1 ? "adaptation" : "adaptations"}
                </p>
              )}
              <p>{size(s)}</p>
            </div>
            {/* Pushed down so the tags in a row line up however long the titles run */}
            {s.publicationStatus && (
              <div className="mt-auto pt-3">
                <span
                  className={`inline-flex items-center gap-2 font-mono text-xs tracking-wider ${
                    tag(s, series).loud ? "text-jump-deep" : "text-ash"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 ${tag(s, series).loud ? "bg-jump" : "bg-tone"}`}
                  />
                  {tag(s, series).label}
                </span>
              </div>
            )}
          </Link>
        ))}
      </div>

      {pages > 1 && (
        <nav
          aria-label="Pages"
          className="flex flex-col items-center gap-4 border-t border-tone mt-12 pt-8"
        >
          <div className="flex flex-wrap justify-center items-center gap-2">
            <PageArrow
              dir="left"
              disabled={page === 1}
              onClick={() => toPage(page - 1)}
            />
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => toPage(n)}
                onPointerEnter={() => warmPage(n)}
                onFocus={() => warmPage(n)}
                aria-current={n === page ? "page" : undefined}
                className={`w-11 h-11 font-mono text-xs border cursor-pointer transition ${
                  n === page
                    ? "border-sumi bg-sumi text-paper"
                    : "border-tone text-ash hover:border-sumi hover:text-sumi"
                }`}
              >
                {n}
              </button>
            ))}
            <PageArrow
              dir="right"
              disabled={page === pages}
              onClick={() => toPage(page + 1)}
            />
          </div>
          <p
            aria-live="polite"
            className="font-mono text-xs tracking-wider text-ash tabular-nums"
          >
            {first}–{first + visible.length - 1} OF {sorted.length}
          </p>
        </nav>
      )}
    </main>
  );
}

function PageArrow({
  dir,
  disabled,
  onClick,
}: {
  dir: "left" | "right";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "left" ? "Previous page" : "Next page"}
      className="w-11 h-11 flex items-center justify-center border border-tone text-sumi hover:border-sumi hover:text-jump disabled:text-tone disabled:border-tone/50 disabled:cursor-default cursor-pointer transition"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="square"
        aria-hidden="true"
      >
        <path d={dir === "left" ? "M15 5L8 12L15 19" : "M9 5L16 12L9 19"} />
      </svg>
    </button>
  );
}
