const SEASON = "pickup:season:";
const RECENT = "pickup:recent";
const RECENT_MAX = 6;

// Storage throws in some private modes, and losing this is never worth an error
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Nothing to do, the page just won't remember
  }
}

export const savedSeason = (slug: string) => read(SEASON + slug);

export const saveSeason = (slug: string, name: string | null) =>
  write(SEASON + slug, name);

export function recentSlugs(): string[] {
  try {
    const list: unknown = JSON.parse(read(RECENT) ?? "[]");
    return Array.isArray(list) ? list.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export function addRecent(slug: string) {
  const list = [slug, ...recentSlugs().filter((s) => s !== slug)];
  write(RECENT, JSON.stringify(list.slice(0, RECENT_MAX)));
}
