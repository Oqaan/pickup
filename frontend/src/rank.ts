type Searchable = { title: string; aliases: string[] };

// Fuse ranks "fr" in Girlfriend as high as in Frieren, so titles starting with
// the query go first, then titles with a word starting with it
export function wordStartsFirst<T extends Searchable>(items: T[], query: string) {
  const q = query.trim().toLowerCase();
  const rank = (s: T) => {
    const names = [s.title, ...s.aliases].map((t) => t.toLowerCase());
    if (names.some((t) => t.replace(/^the /, "").startsWith(q))) return 0;
    if (names.some((t) => t.split(/[^a-z0-9]+/).some((w) => w.startsWith(q))))
      return 1;
    return 2;
  };
  const ranks = new Map(items.map((s) => [s, rank(s)]));
  return [...items].sort((a, b) => ranks.get(a)! - ranks.get(b)!);
}
