export type Adaptation = {
  name: string;
  episodes: number | null;
  episodeStart: number | null;
  episodeEnd: number | null;
  continueChapter: number | null;
  continueVolume: number | null;
  lastCoveredChapter: number | null;
  animeOriginal: boolean;
  caughtUp: boolean;
  notes: string | null;
  coverUrl: string | null;
};

export type SeriesDetail = {
  slug: string;
  title: string;
  titleNative: string | null;
  coverUrl: string | null;
  notes: string | null;
  author: string | null;
  startYear: number | null;
  publicationStatus: string | null;
  totalChapters: number | null;
  totalVolumes: number | null;
  sourceType?: string;
  verifiedAt: string | null; // no date format in JSON
  aliases: string[];
  related: RelatedSeries[];
  adaptations: Adaptation[];
  readingLinks: ReadingLink[];
};

export type RelatedSeries = {
  slug: string;
  title: string;
  coverUrl: string | null;
};

export type NewSeason = {
  name: string;
  addedAt: string;
  coverUrl: string | null;
};

export type SeriesSummary = {
  slug: string;
  title: string;
  coverUrl: string | null;
  aliases: string[];
  // Optional because Vercel can go live before Railway starts sending it
  addedOrder?: number;
  newSeason?: NewSeason | null;
  titleNative?: string | null;
  publicationStatus?: string | null;
  totalChapters?: number | null;
  totalVolumes?: number | null;
  sourceType?: string;
  adaptationCount?: number;
  caughtUp?: boolean;
  continuedBy?: string | null;
};

export type ReadingLink = {
  label: string;
  url: string;
};
