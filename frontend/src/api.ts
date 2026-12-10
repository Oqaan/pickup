import type {
  Adaptation,
  NewSeason,
  SeriesDetail,
  SeriesSummary,
} from "./types";
import { ANSWER_COVER_SIZES, warmCover } from "./cover";

// The series the middleware left in the page, when it's the one we want. It's
// a JSON island we read from the DOM, not a global, so the strict CSP doesn't
// block it
export function seededSeries(slug: string): SeriesDetail | null {
  if (typeof document === "undefined") return null;
  const el = document.getElementById("__pickup__");
  if (!el?.textContent) return null;
  try {
    const series = JSON.parse(el.textContent) as SeriesDetail;
    // After a client-side navigation the island still holds the first page
    return series.slug === slug ? series : null;
  } catch {
    return null;
  }
}

// The full list the page came with, for when we can't call the API. No aliases in it
export function seededList(): SeriesSummary[] | null {
  const raw = readIsland<
    {
      slug: string;
      title: string;
      coverUrl: string | null;
      addedOrder?: number;
      newSeason?: NewSeason | null;
      titleNative?: string | null;
      publicationStatus?: string | null;
      totalChapters?: number | null;
      totalVolumes?: number | null;
      adaptationCount?: number;
      caughtUp?: boolean;
      continuedBy?: string | null;
    }[]
  >("__pickup_list__");
  return raw ? raw.map((s) => ({ ...s, aliases: [] as string[] })) : null;
}

function readIsland<T>(id: string): T | null {
  if (typeof document === "undefined") return null;
  const el = document.getElementById(id);
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as T;
  } catch {
    return null;
  }
}

// Empty in local dev, so requests stay relative and hit the Vite proxy.
// In production, set to the backend's URL (e.g. https://api.pickup.moe).
const API_BASE = import.meta.env.VITE_API_URL ?? "";
const TIMEOUT_MS = 10_000;

// Everything already downloaded, kept until the page is reloaded, so moving
// between pages never asks the server for the same data twice
let listCache: Promise<SeriesSummary[]> | null = null;
let listValue: SeriesSummary[] | null = null;
const detailCache = new Map<string, Promise<SeriesDetail>>();
const detailValues = new Map<string, SeriesDetail>();

// The list if it was already downloaded, otherwise null. Lets the home show
// its cards right away instead of the skeleton when the user comes back
export const cachedSeriesList = () => listValue;

// Same for a series, so a prefetched page opens with its data instead of the skeleton
export const cachedSeriesDetail = (slug: string) =>
  detailValues.get(slug) ?? null;

export function fetchSeriesList(): Promise<SeriesSummary[]> {
  listCache ??= fetch(`${API_BASE}/api/series`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
    .then((res) => {
      if (!res.ok) throw new Error("Failed to load series");
      return res.json() as Promise<SeriesSummary[]>;
    })
    .then((list) => (listValue = list))
    // Forget a failed request, or the error itself would be cached forever
    .catch((e: Error) => {
      listCache = null;
      throw e;
    });
  return listCache;
}

// Put the embedded series in the cache so the first fetch for this slug
// resolves from it, instead of an API call that crawlers can't reach
export function primeSeriesDetail(slug: string, series: SeriesDetail | null) {
  if (series && !detailCache.has(slug)) {
    detailCache.set(slug, Promise.resolve(series));
    detailValues.set(slug, series);
  }
}

function requestSeriesDetail(slug: string): Promise<SeriesDetail> {
  return fetch(`${API_BASE}/api/series/${slug}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).then((res) => {
    if (res.status === 404) throw new Error("not-found");
    if (!res.ok) throw new Error("Failed to load series");
    return res.json() as Promise<SeriesDetail>;
  });
}

function keepSeriesDetail(slug: string, request: Promise<SeriesDetail>) {
  const pending = request
    .then((detail) => {
      detailValues.set(slug, detail);
      return detail;
    })
    // Same as above: a failed request must not stay in the cache
    .catch((e: Error) => {
      detailCache.delete(slug);
      throw e;
    });

  detailCache.set(slug, pending);
  return pending;
}

export function fetchSeriesDetail(slug: string): Promise<SeriesDetail> {
  return (
    detailCache.get(slug) ?? keepSeriesDetail(slug, requestSeriesDetail(slug))
  );
}

// The server answers at most this many series per request
const BATCH_MAX = 24;

// Loads the series behind the cards on screen in one request, so a tap opens
// them without the skeleton
export function prefetchSeriesDetails(slugs: string[]) {
  const missing = [...new Set(slugs)]
    .filter((slug) => !detailCache.has(slug))
    .sort();

  for (let i = 0; i < missing.length; i += BATCH_MAX) {
    const wanted = missing.slice(i, i + BATCH_MAX);
    const batch = fetch(
      `${API_BASE}/api/series/batch?slugs=${wanted.join(",")}`,
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    ).then((res) => {
      if (!res.ok) throw new Error("Failed to load series");
      return res.json() as Promise<SeriesDetail[]>;
    });

    for (const slug of wanted) {
      const own = batch
        .then((list) => list.find((s) => s.slug === slug))
        .catch(() => undefined)
        // A page waiting on a failed batch still gets its series, or the real error
        .then((detail) => detail ?? requestSeriesDetail(slug));
      keepSeriesDetail(slug, own).catch(() => {});
    }
  }
}

// Loads a series before it is clicked, so the click opens it instantly.
// Errors are ignored, the real request will report them
export function prefetchSeriesDetail(slug: string, season?: string) {
  void fetchSeriesDetail(slug)
    .then((detail) => {
      // Warm the cover of the season the page opens on, so the click doesn't wait on a cold fetch
      const opens =
        detail.adaptations.find((a) => a.name === season) ??
        detail.adaptations[defaultSeason(detail.adaptations)];
      const url = opens?.coverUrl ?? detail.coverUrl;
      if (!url) return;
      warmCover(url, [200, 400], ANSWER_COVER_SIZES);
    })
    .catch(() => {});
}

export async function sendSuggestion(query: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/suggestions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Suggestion failed with ${res.status}`);
}

// Most visitors come straight from the newest finale, so that season opens first
export function defaultSeason(adaptations: Adaptation[]) {
  for (let i = adaptations.length - 1; i >= 0; i--) {
    const a = adaptations[i];
    if (a.caughtUp || a.continueChapter || a.continueVolume) return i;
  }
  return 0;
}
