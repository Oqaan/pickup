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
import { useSeo } from "../useSeo";
import { saveScroll, savedScroll } from "../scroll";

// Five per row from 1024px up, three from 640px, two below
const COVER_SIZES = "(min-width: 1024px) 210px, (min-width: 640px) 33vw, 45vw";

// Divisible by two, three and five, so every page ends on a full row
const PER_PAGE = 30;

const SORTS = [
  { id: "popular", label: "POPULAR" },
  { id: "az", label: "A-Z" },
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
function tag(s: SeriesSummary) {
  const source = s.sourceType === "light_novel" ? "NOVEL" : "MANGA";
  if (s.caughtUp) return { label: "ANIME CAUGHT UP", loud: false };
  if (s.publicationStatus === "FINISHED")
    return { label: `${source} IS AHEAD`, loud: true };
  return { label: `${source} ONGOING`, loud: false };
}

function size(s: SeriesSummary) {
  if (s.sourceType === "light_novel") {
    if (s.publicationStatus !== "FINISHED" || !s.totalVolumes) return "Ongoing";
    return `${s.totalVolumes} volumes`;
  }
  if (s.publicationStatus !== "FINISHED" || !s.totalChapters) return "Ongoing";
  const vol = s.totalVolumes ? ` · ${s.totalVolumes} vol` : "";
  return `${s.totalChapters} chapters${vol}`;
}

export default function BrowsePage() {
  useSeo({
    title: "All series on pickup",
    description:
      "Every series pickup covers. Find the anime you finished and get the exact manga chapter to continue from.",
    canonical: "/browse",
  });

  // Start with the list the page came with, then refresh it for real visitors
  const [series, setSeries] = useState<SeriesSummary[]>(
    () => cachedSeriesList() ?? seededList() ?? [],
  );

  useEffect(() => {
    fetchSeriesList()
      .then(setSeries)
      .catch(() => {});
  }, []);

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
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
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
  // Light novels have no chapter count, so on their own they go by volumes
  const length = (s: SeriesSummary) =>
    s.publicationStatus !== "FINISHED"
      ? 0
      : ((type === "novel" ? s.totalVolumes : s.totalChapters) ?? 0);
  const sorted =
    sort === "az"
      ? [...shown].sort((a, b) => a.title.localeCompare(b.title))
      : sort === "longest"
        ? // Ongoing series have no final count yet, so they go last
          [...shown].sort((a, b) => length(b) - length(a))
        : shown;

  const pages = Math.max(1, Math.ceil(sorted.length / PER_PAGE));
  const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), pages);
  const visible = sorted.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const coversOf = (n: number) =>
    sorted
      .slice((n - 1) * PER_PAGE, n * PER_PAGE)
      .flatMap((s) => (s.coverUrl ? [s.coverUrl] : []));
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
  }, [page, sort, type]);

  return (
    <main className="max-w-6xl mx-auto px-6 pt-12 pb-0">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-title text-sumi">Library</h1>
          <p className="font-mono text-xs tracking-widest text-ash mt-3">
            {shown.length} SERIES,{" "}
            {type === "novel" ? "VOLUME BY VOLUME" : "CHAPTER BY CHAPTER"}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <div className="flex gap-5">
            {TYPES.map((t) => (
              <button
                key={t.id}
                onClick={() => go({ type: t.id })}
                aria-pressed={type === t.id}
                className={`font-mono text-xs tracking-widest pb-1 border-b-2 cursor-pointer transition ${
                  type === t.id
                    ? "border-jump text-sumi"
                    : "border-transparent text-ash hover:text-jump"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div ref={menuRef} className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              className="font-mono text-xs tracking-widest pb-1 border-b-2 border-transparent text-ash hover:text-jump cursor-pointer"
            >
              SORT:{" "}
              <span className="text-sumi">
                {SORTS.find((x) => x.id === sort)!.label}
              </span>{" "}
              ▾
            </button>
            {menuOpen && (
              <ul className="absolute right-0 top-full mt-2 z-20 bg-paper border border-sumi w-56">
                {SORTS.map((x) => (
                  <li key={x.id}>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        go({ sort: x.id });
                      }}
                      className={`w-full text-left px-3 py-2 cursor-pointer hover:text-jump ${sort === x.id ? "text-sumi" : "text-ash"}`}
                    >
                      <span className="font-mono text-xs tracking-widest">
                        {x.label}
                        {sort === x.id && " ✓"}
                      </span>
                      {x.id === "longest" && (
                        <span className="block font-body text-xs text-ash mt-0.5">
                          Finished first, by{" "}
                          {type === "novel" ? "volumes" : "chapters"}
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

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-10 mt-10">
        {visible.map((s) => (
          <Link
            key={s.slug}
            to={`/anime/${s.slug}`}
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
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <p className="font-body text-sm text-sumi group-hover:text-jump mt-3 leading-snug">
              {s.title}
            </p>
            {s.titleNative && (
              <p className="font-jp text-xs text-ash mt-0.5 truncate">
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
                  className={`inline-block font-mono text-xs tracking-widest px-2 py-1 border ${
                    tag(s).loud
                      ? "border-jump text-jump"
                      : "border-tone text-ash"
                  }`}
                >
                  {tag(s).label}
                </span>
              </div>
            )}
          </Link>
        ))}
      </div>

      {pages > 1 && (
        <nav
          aria-label="Pages"
          className="flex justify-center gap-2 border-t border-tone mt-12 pt-8"
        >
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => go({ page: n })}
              onPointerEnter={() => warmPage(n)}
              onFocus={() => warmPage(n)}
              aria-current={n === page ? "page" : undefined}
              className={`w-10 h-10 font-mono text-xs border cursor-pointer transition ${
                n === page
                  ? "border-sumi bg-sumi text-paper"
                  : "border-tone text-ash hover:border-sumi hover:text-sumi"
              }`}
            >
              {n}
            </button>
          ))}
        </nav>
      )}
    </main>
  );
}
