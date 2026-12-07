import { prefetchSeriesDetails } from "./api";

const slugOf = new WeakMap<Element, string>();
const refs = new Map<string, (el: Element | null) => (() => void) | undefined>();
const waiting = new Set<string>();
let timer: number | undefined;
let observer: IntersectionObserver | undefined;

function send() {
  timer = undefined;
  prefetchSeriesDetails([...waiting]);
  waiting.clear();
}

function watcher() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const slug = slugOf.get(entry.target);
        if (!entry.isIntersecting || !slug) continue;
        observer?.unobserve(entry.target);
        waiting.add(slug);
      }
      // Cards arrive one by one while scrolling, so wait a moment and ask for them together
      if (waiting.size > 0) timer ??= window.setTimeout(send, 150);
    },
    { rootMargin: "200px" },
  );
  return observer;
}

const savesData = () =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    ?.saveData === true;

// Ref for a card that links to a series, so the series is loaded once the card is on screen
export function preloadOnScreen(slug: string) {
  let ref = refs.get(slug);
  if (!ref) {
    ref = (el) => {
      if (!el || typeof IntersectionObserver === "undefined" || savesData()) {
        return;
      }
      slugOf.set(el, slug);
      watcher().observe(el);
      return () => observer?.unobserve(el);
    };
    refs.set(slug, ref);
  }
  return ref;
}
