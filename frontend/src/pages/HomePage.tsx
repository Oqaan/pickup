import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { SeriesSummary } from "../types";
import {
  cachedSeriesList,
  fetchSeriesList,
  prefetchSeriesDetail,
  seededList,
} from "../api";
import { cover } from "../cover";
import { preloadOnScreen } from "../preload";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSeo } from "../useSeo";
import SearchBar from "../components/SearchBar";
import SuggestButton from "../components/SuggestButton";
import Shelf from "../components/Shelf";
import { isTyping } from "../keys";
import { wordStartsFirst } from "../rank";

// Opening a series throws this page away, so save what the user had open.
// Saved per history entry, so going back finds it and a fresh visit does not
type Remembered = { scroll: number; shown?: number };

type FuseModule = typeof import("fuse.js").default;

// Outlives the page so going back to a search doesn't flash the full list
let loadedFuse: FuseModule | null = null;

// How wide a cover lands on screen: five per row from 1024px up, three from 640px, two below
const COVER_SIZES = "(min-width: 1024px) 210px, (min-width: 640px) 33vw, 50vw";

const SHELF_MAX = 15;
const SEASON_WINDOW_START = new Date(Date.now() - 30 * 86_400_000)
  .toISOString()
  .slice(0, 10);

// The home shows the top ten, a search starts with ten results and each click adds more
const PER_PAGE = 10;
const STEP = 30;

// Cards past this point appear without animating. A layout animation measures
// every element it sits on, and the entrance is over before they are scrolled to
const ANIMATED = 20;

const remembered = (key: string): Remembered | null => {
  const raw = sessionStorage.getItem(`home:${key}`);
  return raw ? (JSON.parse(raw) as Remembered) : null;
};

const remember = (key: string, patch: Partial<Remembered>) => {
  const base = remembered(key) ?? { scroll: 0 };
  sessionStorage.setItem(`home:${key}`, JSON.stringify({ ...base, ...patch }));
};

// A reload starts clean, so drop it all unless the user came back. The history
// key cannot tell us that, it survives a reload too. Runs once per page load
const [navigation] = performance.getEntriesByType(
  "navigation",
) as PerformanceNavigationTiming[];
if (navigation?.type !== "back_forward") {
  for (const k of Object.keys(sessionStorage)) {
    if (k.startsWith("home:")) sessionStorage.removeItem(k);
  }
}

export default function HomePage() {
  useSeo({
    title: "pickup - where to start the manga after the anime",
    canonical: "/",
  });
  // Start with the list the page came with, so it shows right away without the API
  const [series, setSeries] = useState<SeriesSummary[]>(
    () => cachedSeriesList() ?? seededList() ?? [],
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const setQuery = (value: string) =>
    setSearchParams(value ? { q: value } : {}, { replace: true });
  const [loading, setLoading] = useState(
    () => cachedSeriesList() === null && seededList() === null,
  );
  const [error, setError] = useState(false);
  const reduceMotion = useReducedMotion();
  const { key: historyKey } = useLocation();
  const navigate = useNavigate();
  const [searchShown, setSearchShown] = useState(
    () => remembered(historyKey)?.shown ?? PER_PAGE,
  );
  const [Fuse, setFuse] = useState<FuseModule | null>(() => loadedFuse);
  // A query from the URL needs the search library right away, not on first click
  const [wantsFuse, setWantsFuse] = useState(query.length >= 2);
  // A saved scroll position means the user is coming back to a list they have
  // already seen. The cards then skip their entrance, which would otherwise
  // run as a wave down the page while they wait at the bottom for their spot
  const [returning] = useState(() => (remembered(historyKey)?.scroll ?? 0) > 0);

  const grid = {
    hidden: {},
    shown: { transition: { staggerChildren: reduceMotion ? 0 : 0.03 } },
  };

  const card = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 8 },
    shown: { opacity: 1, y: 0 },
  };

  const searchRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target)) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    fetchSeriesList()
      .then(setSeries)
      // The list the page came with is still good enough to show
      .catch(() => setError(seededList() === null))
      .finally(() => setLoading(false));
  }, []);

  // Most visitors never search, so the search library is only fetched once
  // the field is clicked, well before the second character starts a search
  useEffect(() => {
    if (!wantsFuse || Fuse) return;
    let live = true;
    void import("fuse.js").then((m) => {
      loadedFuse = m.default;
      if (live) setFuse(() => m.default);
    });
    return () => {
      live = false;
    };
  }, [wantsFuse, Fuse]);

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

  // Wait for the cards, the skeleton is too short to scroll that far
  const ready = !loading && (query.length < 2 || fuse !== null);
  useLayoutEffect(() => {
    if (!ready) return;
    const y = remembered(historyKey)?.scroll ?? 0;
    if (y > 0) window.scrollTo(0, y);
  }, [ready, historyKey]);

  const results =
    query.length >= 2 && fuse
      ? wordStartsFirst(
          fuse.search(query).map((r) => r.item),
          query,
        )
      : series;

  const searching = query.length >= 2;
  const limit = searching ? searchShown : PER_PAGE;
  const visible = results.slice(0, limit);
  const remaining = results.length - limit;
  // Three columns leave the tenth card alone on its own row, so it waits for
  // the next page. Only while there is a next page to wait for
  const clamped = limit === PER_PAGE && remaining > 0;

  const newest = series
    .filter((s) => s.addedOrder != null)
    .sort((a, b) => b.addedOrder! - a.addedOrder!)
    .slice(0, SHELF_MAX);

  const newSeasons = series
    .flatMap((s) => (s.newSeason ? [{ ...s, newSeason: s.newSeason }] : []))
    .sort((a, b) => b.newSeason.addedAt.localeCompare(a.newSeason.addedAt));
  // Everything from the last month, but never fewer than a full row
  const recentSeasons = newSeasons.filter(
    (s) => s.newSeason.addedAt >= SEASON_WINDOW_START,
  ).length;
  const shownSeasons = newSeasons.slice(
    0,
    Math.min(Math.max(recentSeasons, 5), SHELF_MAX),
  );

  const label =
    query.length < 2
      ? "MOST POPULAR"
      : `${results.length} ${results.length === 1 ? "RESULT" : "RESULTS"}`;

  if (error) {
    return (
      <main className="max-w-6xl mx-auto px-6 pt-12 pb-0">
        <p className="font-mono text-xs tracking-wider text-ash">
          SOMETHING WENT WRONG
        </p>
        <h1 className="font-display text-notice text-sumi mt-3">
          Couldn't load the list.
        </h1>
        <p className="font-body text-base text-sumi/70 mt-4 max-w-md leading-relaxed">
          Try reloading the page. If it keeps happening, something's off on my
          end.
        </p>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-6 pt-12 pb-0">
      <div className="lg:flex lg:items-center lg:justify-between lg:gap-16">
        <div>
          <h1 className="font-display text-hero text-sumi">
            Stop watching.
            <br />
            <span className="text-jump">Start reading.</span>
          </h1>
          <p className="font-body text-base text-sumi/70 mt-4 max-w-md leading-relaxed">
            Wherever you left the anime, pick the series and get the chapter to
            read from.
          </p>
        </div>

        <div className="hidden lg:block relative w-72 h-56 shrink-0">
          {[0, 1, 2].map((i) => {
            const s = series[i];
            const place = {
              left: `${i * 5}rem`,
              marginTop: i === 1 ? 0 : "1rem",
              transform: `rotate(${(i - 1) * 6}deg)`,
              zIndex: i === 1 ? 2 : 1,
            };
            return s ? (
              <Link
                key={s.slug}
                to={`/anime/${s.slug}`}
                // Ranks 1 to 3 repeat right below, so keyboards and screen readers skip the fan
                tabIndex={-1}
                aria-hidden="true"
                ref={preloadOnScreen(s.slug)}
                onPointerEnter={() => prefetchSeriesDetail(s.slug)}
                className="absolute top-0 w-32 transition duration-200 hover:-translate-y-1"
                style={place}
              >
                <div className="spine relative aspect-2/3 bg-tone/30">
                  {s.coverUrl && (
                    <img
                      {...cover(s.coverUrl, [200, 400], "128px")}
                      alt=""
                      // Lazy so phones, where the fan is hidden, never download it
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </Link>
            ) : (
              <div
                key={i}
                className="absolute top-0 w-32 aspect-2/3 bg-tone/20"
                style={place}
              />
            );
          })}
        </div>
      </div>

      <div ref={searchBoxRef} className="mt-8 sm:mt-10 scroll-mt-4">
        <SearchBar
          ref={searchRef}
          value={query}
          onChange={(value) => {
            setQuery(value);
            // A new query is a new list, so it starts at the first page again
            setSearchShown(PER_PAGE);
          }}
          onFocus={() => {
            setWantsFuse(true);
            // The phone keyboard would otherwise cover the results below the hero
            if (window.matchMedia("(max-width: 639px)").matches) {
              searchBoxRef.current?.scrollIntoView({
                block: "start",
                behavior: reduceMotion ? "auto" : "smooth",
              });
            }
          }}
          onClear={() => {
            setQuery("");
            setSearchShown(PER_PAGE);
            searchRef.current?.focus();
          }}
          onEnter={() => {
            if (searching && results[0]) navigate(`/anime/${results[0].slug}`);
          }}
        />
      </div>

      {!searching && (loading || newest.length > 0) && (
        <Shelf
          label="NEWLY ADDED"
          title="New on the shelf."
          className="mt-10 sm:mt-12"
          onOpen={() => remember(historyKey, { scroll: window.scrollY })}
          cards={
            loading
              ? null
              : newest.map((s) => ({
                  slug: s.slug,
                  to: `/anime/${s.slug}`,
                  title: s.title,
                  coverUrl: s.coverUrl,
                }))
          }
        />
      )}

      {!searching && (loading || shownSeasons.length > 0) && (
        <Shelf
          label="NEW SEASONS"
          title="Fresh chapters to read."
          className="mt-10"
          onOpen={() => remember(historyKey, { scroll: window.scrollY })}
          tagged
          cards={
            loading
              ? null
              : shownSeasons.map(({ slug, title, coverUrl, newSeason }) => ({
                  slug,
                  to: `/anime/${slug}?season=${encodeURIComponent(newSeason.name)}`,
                  season: newSeason.name,
                  title,
                  coverUrl: newSeason.coverUrl ?? coverUrl,
                  tag: newSeason.name.toUpperCase(),
                }))
          }
        />
      )}

      <p
        aria-live="polite"
        className={`font-mono text-xs tracking-wider mt-12 sm:mt-16 ${searching ? "text-ash" : "text-jump-deep"}`}
      >
        {label}
      </p>
      {!searching && (
        <h2 className="font-display text-notice text-sumi mt-3">
          Fan favorites.
        </h2>
      )}

      <div
        className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-6 gap-y-10 ${searching ? "mt-4" : "mt-6"}`}
        aria-busy={!ready}
      >
        {!ready ? (
          Array.from({ length: PER_PAGE }).map((_, i) => (
            <div key={i} className={i === 9 ? "sm:max-lg:hidden" : ""}>
              <div className="aspect-2/3 bg-tone/20" />
              <div className="h-3 w-3/4 bg-tone/20 mt-3" />
            </div>
          ))
        ) : (
          <motion.div
            className="contents"
            variants={grid}
            initial={returning ? "shown" : "hidden"}
            animate="shown"
          >
            <AnimatePresence mode="popLayout">
              {visible.map((s, i) => {
                const animated = i < ANIMATED;
                const Card = animated ? motion.div : "div";
                return (
                  <Card
                    key={s.slug}
                    {...(animated && {
                      layout: reduceMotion ? false : ("position" as const),
                      variants: card,
                      exit: { opacity: 0, transition: { duration: 0.15 } },
                      transition: reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.25, ease: [0.2, 0, 0, 1] as const },
                    })}
                    className={clamped && i === 9 ? "sm:max-lg:hidden" : ""}
                  >
                    <Link
                      to={`/anime/${s.slug}`}
                      ref={preloadOnScreen(s.slug)}
                      // Save the scroll position on the way out
                      onClick={() =>
                        remember(historyKey, {
                          scroll: window.scrollY,
                          shown: searchShown,
                        })
                      }
                      // Load the series before the click, not after it
                      onPointerEnter={() => prefetchSeriesDetail(s.slug)}
                      onFocus={() => prefetchSeriesDetail(s.slug)}
                      className="group block"
                    >
                      <div className="spine relative aspect-2/3 bg-tone/30 overflow-hidden ring-1 ring-transparent group-hover:ring-sumi transition duration-200 group-hover:-translate-y-1">
                        {s.coverUrl && (
                          <img
                            {...cover(s.coverUrl, [300, 600], COVER_SIZES)}
                            alt=""
                            // The first row is the biggest thing a visitor sees,
                            // so it loads straight away. On the way back it sits
                            // above their scroll position and would only take
                            // bandwidth from the covers they are looking at
                            loading={i < 5 && !returning ? "eager" : "lazy"}
                            fetchPriority={
                              i < 5 && !returning ? "high" : undefined
                            }
                            className="w-full h-full object-cover"
                          />
                        )}
                        {!searching && i < 10 && (
                          <span
                            aria-hidden="true"
                            className="absolute z-10 left-0 bottom-0 bg-paper pr-3 pt-2 font-display text-title text-jump"
                          >
                            {i + 1}
                          </span>
                        )}
                      </div>
                      <p className="font-body text-sm text-sumi group-hover:text-jump-deep mt-3 leading-normal">
                        {s.title}
                      </p>
                    </Link>
                  </Card>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {searching && remaining > 0 && (
        <button
          onClick={() => setSearchShown((n) => n + STEP)}
          className="w-full border-t border-tone mt-10 pt-6 font-mono text-xs tracking-wider text-ash hover:text-jump-deep cursor-pointer"
        >
          {remaining <= STEP
            ? `SHOW ALL ${results.length} RESULTS`
            : `SHOW ${STEP} MORE`}
        </button>
      )}

      {!searching && !loading && (
        <Link
          to="/browse"
          className="block w-full border-t border-tone mt-10 pt-6 text-center font-mono text-xs tracking-wider text-ash hover:text-jump-deep"
        >
          BROWSE ALL {series.length} SERIES →
        </Link>
      )}

      {searching && ready && results.length === 0 && (
        <div className="mt-8">
          <p className="font-body text-sm text-sumi/70 max-w-prose">
            Not in the database yet. Every entry is verified by hand, so the
            list grows a few series at a time.
          </p>
          <div className="flex flex-wrap gap-x-8 gap-y-3 mt-4">
            <SuggestButton
              key={query}
              query={query.trim()}
              className="inline-block font-mono text-xs tracking-wider"
            />
            <Link
              to="/browse"
              className="font-mono text-xs tracking-wider text-ash hover:text-jump-deep"
            >
              BROWSE ALL {series.length} SERIES →
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
