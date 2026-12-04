import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { SeriesDetail } from "../types";
import {
  cachedSeriesDetail,
  fetchSeriesDetail,
  prefetchSeriesDetail,
  primeSeriesDetail,
  seededSeries,
} from "../api";
import { useSeo } from "../useSeo";
import { seriesDescription, seriesTitle } from "../seo";
import { ANSWER_COVER_SIZES, cover, warmCover } from "../cover";
import CountUp from "../components/CountUp";
import AdaptationProgress from "../components/AdaptationProgress";
import SeasonPicker from "../components/SeasonPicker";
import { issueUrl } from "../issue";
import { addRecent, saveSeason, savedSeason } from "../saved";

// Desktop share dialogs are clunky, so only touch devices get the system menu
const nativeShare =
  typeof navigator !== "undefined" &&
  "share" in navigator &&
  matchMedia("(pointer: coarse)").matches;

function SeriesView() {
  const { slug } = useParams();
  // Start with what the middleware embedded. A blank first render is what
  // Google was reading as a soft 404
  const [series, setSeries] = useState<SeriesDetail | null>(
    slug ? (seededSeries(slug) ?? cachedSeriesDetail(slug)) : null,
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();
  // Going back is what leaves the home list as the user had it. The key is
  // "default" when they opened this link directly, so there is nothing to go
  // back to
  const { key: historyKey } = useLocation();
  const cameFromApp = historyKey !== "default";

  const backToSearch = cameFromApp ? (
    <button
      onClick={() => navigate(-1)}
      className="py-3 -my-3 font-mono text-xs tracking-widest text-ash hover:text-jump cursor-pointer"
    >
      ← BACK
    </button>
  ) : (
    <Link
      to="/"
      className="inline-block py-3 -my-3 font-mono text-xs tracking-widest text-ash hover:text-jump"
    >
      ← BACK TO SEARCH
    </Link>
  );

  const swap = {
    initial: { opacity: 0, y: reduceMotion ? 0 : 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: reduceMotion ? 0 : -6 },
    transition: {
      duration: reduceMotion ? 0 : 0.2,
      ease: [0.2, 0, 0, 1] as const,
    },
  };

  const canonical = slug ? `/anime/${slug}` : undefined;
  useSeo(
    error === "not-found"
      ? { title: "Not found - pickup", noindex: true }
      : series
        ? {
            title: seriesTitle(series),
            description: seriesDescription(series),
            canonical,
            image: series.coverUrl ?? undefined,
            ogType: "article",
          }
        : { title: "pickup", canonical },
  );

  useEffect(() => {
    if (!slug) return;
    // Resolve the page we opened on from the embedded series, not an API call
    // the crawler can't make
    primeSeriesDetail(slug, seededSeries(slug));
    fetchSeriesDetail(slug)
      .then(setSeries)
      .catch((e: Error) => setError(e.message));
  }, [slug]);

  useEffect(() => {
    if (series) addRecent(series.slug);
  }, [series]);

  // Warm the other seasons' covers so switching between them stays instant
  useEffect(() => {
    if (!series) return;
    for (const a of series.adaptations) {
      if (a.coverUrl) warmCover(a.coverUrl, [200, 400], ANSWER_COVER_SIZES);
    }
  }, [series]);

  const related = series?.related ?? [];

  if (error === "not-found") {
    return (
      <main className="max-w-2xl mx-auto px-6 pt-12 pb-0">
        <p className="font-mono text-xs tracking-widest text-ash">NOT FOUND</p>
        <h1 className="font-display text-notice text-sumi mt-3">
          No entry for "{slug}" yet.
        </h1>
        <p className="font-body text-base text-sumi/70 mt-4 max-w-md leading-relaxed">
          This one isn't in the database. The list grows by hand, one verified
          series at a time.
        </p>
        <div className="flex gap-4 mt-8 font-mono text-xs tracking-widest">
          <Link to="/" className="text-sumi hover:text-jump">
            ← BACK TO SEARCH
          </Link>
          <span className="text-tone">·</span>
          <a
            href={issueUrl(`Suggest: ${slug}`)}
            target="_blank"
            rel="noreferrer"
            className="text-sumi hover:text-jump"
          >
            SUGGEST IT
          </a>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="max-w-2xl mx-auto px-6 pt-12 pb-0">
        <p className="font-mono text-xs tracking-widest text-ash">
          SOMETHING WENT WRONG
        </p>
        <h1 className="font-display text-notice text-sumi mt-3">
          Couldn't load this one.
        </h1>
        <p className="font-body text-base text-sumi/70 mt-4 max-w-md leading-relaxed">
          Try reloading the page. If it keeps happening, something's off on my
          end.
        </p>
        <Link
          to="/"
          className="inline-block mt-8 font-mono text-xs tracking-widest text-sumi hover:text-jump"
        >
          ← BACK TO SEARCH
        </Link>
      </main>
    );
  }

  if (!series) {
    return (
      <main
        className="max-w-2xl lg:max-w-6xl mx-auto px-6 pt-12 pb-0 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-16"
        aria-busy="true"
      >
        <div className="hidden lg:block aspect-2/3 bg-tone/30" />
        <div>
          <div className="h-3 w-32 bg-tone/20 mb-8" />
          <div className="h-12 w-64 bg-tone/30" />
          <div className="h-3 w-24 bg-tone/20 mt-4" />
          <div className="h-3 w-48 bg-tone/20 mt-12 sm:mt-16" />
          <div className="flex gap-2 mt-4">
            <div className="h-9 w-24 bg-tone/20" />
            <div className="h-9 w-24 bg-tone/20" />
          </div>
          <div className="mt-12 sm:mt-16 pt-8 border-t border-tone flex flex-col sm:flex-row gap-6 sm:gap-8 sm:items-start">
            <div className="flex-1 min-w-0">
              <div className="h-3 w-32 bg-tone/20" />
              <div className="h-14 sm:h-17 w-48 bg-tone/30 mt-3" />
              <div className="h-3 w-56 bg-tone/20 mt-4" />
              <div className="h-3 w-40 bg-tone/20 mt-1" />
            </div>
            <div className="w-44 sm:w-40 shrink-0 lg:hidden">
              <div className="aspect-2/3 bg-tone/30" />
              <div className="h-3 w-14 bg-tone/20 mt-2 mx-auto" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  // A shared link wins over the season picked on an earlier visit
  const wanted = searchParams.get("season") ?? savedSeason(series.slug);
  const linked = series.adaptations.findIndex((a) => a.name === wanted);
  const selected = Math.max(linked, 0);
  const pickSeason = (i: number) => {
    saveSeason(series.slug, i === 0 ? null : series.adaptations[i].name);
    setSearchParams(i === 0 ? {} : { season: series.adaptations[i].name }, {
      replace: true,
      preventScrollReset: true,
    });
  };
  const current = series.adaptations[selected];
  const seasonNames = series.adaptations.map((a) => a.name);
  const novel = series.sourceType === "light_novel";
  // Light novels have no running chapter count, so the volume is the answer
  const answer = novel ? current.continueVolume : current.continueChapter;
  const total = novel ? series.totalVolumes : series.totalChapters;
  // Where each season stops in the source, for the segments in the progress bar
  const seasonEnds = series.adaptations.map((a) => {
    if (a.caughtUp) return total;
    if (novel) return a.continueVolume ? a.continueVolume - 1 : null;
    return (
      a.lastCoveredChapter ?? (a.continueChapter ? a.continueChapter - 1 : null)
    );
  });
  // Webtoons have no per-volume covers, so use the series cover instead of nothing
  const answerCover = current.coverUrl ?? series.coverUrl;

  const hasInfo =
    series.author ||
    series.startYear ||
    series.publicationStatus ||
    series.totalChapters ||
    series.totalVolumes;

  const notes = current.notes ? (
    <p className="font-body text-sm text-sumi/70 mt-4 max-w-prose leading-relaxed">
      {current.notes}
    </p>
  ) : null;

  const answerCoverBlock = (className: string) => (
    <AnimatePresence mode="popLayout" initial={false}>
      {answerCover && (
        <motion.div key={answerCover} {...swap} className={className}>
          <div className="spine relative">
            <img
              {...cover(answerCover, [200, 400], ANSWER_COVER_SIZES)}
              alt={
                current.continueVolume
                  ? `Volume ${current.continueVolume} cover`
                  : `${series.title} cover`
              }
              fetchPriority="high"
              className="w-full aspect-2/3 object-cover bg-tone/30"
            />
          </div>
          {current.continueVolume && (
            <p className="font-mono text-xs text-ash mt-2 text-center">
              Vol. {current.continueVolume}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  const status =
    series.publicationStatus === "RELEASING"
      ? "Ongoing"
      : series.publicationStatus === "FINISHED"
        ? "Finished"
        : series.publicationStatus;

  const shownAnswer = current.caughtUp
    ? "caught up"
    : novel && current.continueVolume
      ? `volume ${current.continueVolume}`
      : current.continueChapter
        ? `chapter ${current.continueChapter}${current.continueVolume ? `, volume ${current.continueVolume}` : ""}`
        : "no starting point";
  const pageUrl =
    `https://pickup.moe/anime/${series.slug}` +
    (selected === 0 ? "" : `?season=${encodeURIComponent(current.name)}`);
  const copyLink = async () => {
    if (nativeShare) {
      await navigator
        .share({
          title: `${series.title}, after ${current.name}`,
          url: pageUrl,
        })
        .catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(pageUrl);
    } catch {
      setCopyFailed(true);
      return;
    }
    setCopyFailed(false);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const copyButton = (
    <>
      <button
        onClick={copyLink}
        className="flex items-center gap-2 mt-3 py-3 -mb-3 font-mono text-xs tracking-widest text-sumi hover:text-jump cursor-pointer"
      >
        {nativeShare ? (
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
            className="size-4"
          >
            <path d="M8 10V2M5 5l3-3 3 3M4 8H3v6h10V8h-1" />
          </svg>
        ) : copied ? (
          <motion.svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className="size-4 text-jump"
            initial={reduceMotion ? false : { scale: 1.8, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
          >
            <path d="M3 8.5l3 3 7-7" />
          </motion.svg>
        ) : (
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
            className="size-4"
          >
            <path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.5 2.5 0 013.5 3.5L10.5 8M9 11.5l-1.2 1.2a2.5 2.5 0 01-3.5-3.5L5.5 8" />
          </svg>
        )}
        {nativeShare
          ? "SHARE"
          : copied
            ? "COPIED"
            : copyFailed
              ? "COPY FAILED"
              : "COPY LINK"}
      </button>
      {copyFailed && (
        <p className="mt-5 font-mono text-xs text-ash break-all select-all">
          {pageUrl}
        </p>
      )}
    </>
  );
  const reportUrl = issueUrl(
    `Wrong chapter: ${series.title}, ${current.name}`,
    [
      `Page: ${pageUrl}`,
      `Season: ${current.name}`,
      `Shown: ${shownAnswer}`,
      "Should be: ",
      "Source: ",
    ].join("\n"),
  );

  return (
    <main className="max-w-2xl lg:max-w-6xl mx-auto px-6 pt-12 pb-0 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-16">
      <div className="lg:col-start-2">
        <div className="mb-8">{backToSearch}</div>
        <h1 className="font-display text-title text-sumi">{series.title}</h1>
        {series.titleNative && (
          <p className="font-jp text-sm text-ash mt-2">{series.titleNative}</p>
        )}
        {series.aliases && series.aliases.length > 0 && (
          <p className="font-mono text-xs text-ash mt-2">
            aka {series.aliases.join(", ")}
          </p>
        )}
        {series.notes && (
          <p className="font-body text-sm text-sumi/70 mt-4 max-w-prose leading-relaxed">
            {series.notes}
          </p>
        )}

        <p className="font-mono text-xs tracking-widest text-ash mt-12 sm:mt-16">
          HOW FAR HAVE YOU WATCHED?
        </p>

        <SeasonPicker
          names={seasonNames}
          selected={selected}
          onPick={pickSeason}
        />

        <div className="mt-12 sm:mt-16 pt-8 border-t border-tone flex flex-col sm:flex-row gap-6 sm:gap-8 sm:items-start relative">
          <div className="flex-1 min-w-0">
            {current.caughtUp ? (
              <>
                <p className="font-mono text-xs tracking-widest text-ash">
                  NOTHING LEFT
                </p>
                <p className="font-display text-answer-prose text-sumi text-balance mt-3">
                  You're all caught up.
                </p>
                <p className="font-body text-sm text-sumi/70 mt-4 max-w-prose leading-relaxed">
                  The anime covers the {novel ? "light novel" : "manga"} through
                  to the end.
                </p>
                {total && (
                  <AdaptationProgress
                    covered={total}
                    next={total + 1}
                    total={total}
                    ends={seasonEnds}
                    selected={selected}
                    ongoing={false}
                    source={novel ? "light novel" : "manga"}
                    unit={novel ? "volume" : "chapter"}
                  />
                )}
                {notes}
              </>
            ) : answer ? (
              <>
                <p className="font-mono text-xs tracking-widest text-ash">
                  START READING AT
                </p>
                <p className="font-display text-answer text-jump mt-3">
                  <CountUp value={answer} />
                  <span className="font-body text-base text-sumi ml-3">
                    {novel ? "volume" : "chapter"}
                  </span>
                </p>
                <p className="font-mono text-xs text-sumi mt-4">
                  {!novel &&
                    current.continueVolume &&
                    `Volume ${current.continueVolume} · `}
                  {current.name}
                  {current.episodeStart && current.episodeEnd
                    ? ` · Episodes ${current.episodeStart}-${current.episodeEnd}`
                    : current.episodes && ` · ${current.episodes} episodes`}
                </p>
                {total && (
                  <AdaptationProgress
                    covered={
                      novel
                        ? answer - 1
                        : (current.lastCoveredChapter ?? answer - 1)
                    }
                    next={answer}
                    total={total}
                    ends={seasonEnds}
                    selected={selected}
                    ongoing={series.publicationStatus === "RELEASING"}
                    source={novel ? "light novel" : "manga"}
                    unit={novel ? "volume" : "chapter"}
                  />
                )}
                {current.animeOriginal && (
                  <p className="font-mono text-xs tracking-widest text-sumi border border-sumi px-3 py-2 mt-6 inline-block">
                    ANIME ORIGINAL STORY
                  </p>
                )}
                {notes}
              </>
            ) : (
              <>
                <p className="font-mono text-xs tracking-widest text-ash">
                  NO STARTING POINT
                </p>
                <p className="font-display text-answer-prose text-sumi text-balance mt-3">
                  Not a continuation point.
                </p>
                {notes}
              </>
            )}
            {copyButton}
          </div>

          {answerCoverBlock("w-44 sm:w-40 shrink-0 lg:hidden")}
        </div>
      </div>

      <aside className="lg:col-start-1 lg:row-start-1 lg:row-span-2">
        {answerCoverBlock("hidden lg:block")}
        {hasInfo && (
          <dl className="tabular-nums mt-10 lg:mt-8 grid grid-cols-3 lg:grid-cols-2 gap-x-8 gap-y-6">
            {series.author && (
              <div className="col-span-3 sm:col-span-1 lg:col-span-2">
                <dt className="font-mono text-xs tracking-widest text-ash">
                  AUTHOR
                </dt>
                <dd className="font-body text-sm text-sumi mt-1">
                  {series.author}
                </dd>
              </div>
            )}
            {series.startYear && (
              <div>
                <dt className="font-mono text-xs tracking-widest text-ash">
                  STARTED
                </dt>
                <dd className="font-body text-sm text-sumi mt-1">
                  {series.startYear}
                </dd>
              </div>
            )}
            {status && (
              <div>
                <dt className="font-mono text-xs tracking-widest text-ash">
                  STATUS
                </dt>
                <dd className="font-body text-sm text-sumi mt-1">{status}</dd>
              </div>
            )}
            {series.totalChapters && (
              <div>
                <dt className="font-mono text-xs tracking-widest text-ash">
                  CHAPTERS
                </dt>
                <dd className="font-body text-sm text-sumi mt-1">
                  {series.totalChapters}
                </dd>
              </div>
            )}
            {series.totalVolumes && (
              <div>
                <dt className="font-mono text-xs tracking-widest text-ash">
                  VOLUMES
                </dt>
                <dd className="font-body text-sm text-sumi mt-1">
                  {series.totalVolumes}
                </dd>
              </div>
            )}
          </dl>
        )}
      </aside>

      <div className="mt-12 sm:mt-16 pt-8 border-t border-tone flex items-start justify-between gap-6 max-w-2xl lg:col-start-2">
        <div>
          {series.readingLinks.length > 0 && (
            <>
              <p className="font-mono text-xs tracking-widest text-ash">
                WHERE TO READ
              </p>
              <div className="flex flex-wrap gap-3 mt-4">
                {series.readingLinks.map((l) => (
                  <a
                    key={l.url}
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-body text-sm px-4 py-2 border border-tone text-sumi hover:bg-sumi hover:border-sumi hover:text-paper transition"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="shrink-0 text-right font-mono text-xs tracking-widest">
          {series.verifiedAt && (
            <p className="text-ash">
              VERIFIED{" "}
              {new Date(series.verifiedAt).toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
                // Plain dates parse as UTC, so local time can show the day before
                timeZone: "UTC",
              })}
            </p>
          )}
          <a
            href={reportUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block -mt-1 py-3 -mb-3 text-sumi hover:text-jump"
          >
            WRONG? REPORT IT
          </a>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16 sm:mt-24 pt-8 border-t border-tone lg:col-span-2">
          <p className="font-mono text-xs tracking-widest text-ash">
            MORE SERIES
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 mt-4">
            {related.map((s, i) => (
              <Link
                key={s.slug}
                to={`/anime/${s.slug}`}
                onPointerEnter={() => prefetchSeriesDetail(s.slug)}
                onFocus={() => prefetchSeriesDetail(s.slug)}
                // Hidden on mobile so the two-column grid stays an even 2x2
                className={`group block ${i >= 4 ? "hidden sm:block" : ""}`}
              >
                <div className="spine relative aspect-2/3 bg-tone/30 overflow-hidden ring-1 ring-transparent group-hover:ring-sumi transition duration-200 group-hover:-translate-y-1">
                  {s.coverUrl && (
                    <img
                      {...cover(
                        s.coverUrl,
                        [200, 400],
                        "(min-width: 1024px) 200px, (min-width: 640px) 120px, 45vw",
                      )}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <p className="font-body text-xs text-sumi group-hover:text-jump mt-2 leading-snug truncate">
                  {s.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

// The route stays mounted between series, so without the key the picked season
// would carry over and point past the end of a shorter list
export default function SeriesPage() {
  const { slug } = useParams();
  return <SeriesView key={slug} />;
}
