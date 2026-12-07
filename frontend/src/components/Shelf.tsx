import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "motion/react";
import { cover } from "../cover";
import { prefetchSeriesDetail } from "../api";
import { preloadOnScreen } from "../preload";

const SIZES = "(min-width: 1024px) 210px, (min-width: 640px) 30vw, 42vw";

export type ShelfCard = {
  slug: string;
  to: string;
  title: string;
  coverUrl: string | null;
  season?: string;
  tag?: string;
};

type Props = {
  label: string;
  title: string;
  cards: ShelfCard[] | null;
  tagged?: boolean;
  onOpen: () => void;
  className?: string;
};

function Arrow({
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
      aria-label={dir === "left" ? "Scroll back" : "Scroll forward"}
      className="w-9 h-9 flex items-center justify-center border border-tone text-sumi hover:border-sumi hover:text-jump disabled:text-tone disabled:border-tone/50 disabled:cursor-default cursor-pointer transition"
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

export default function Shelf({
  label,
  title,
  cards,
  tagged,
  onOpen,
  className,
}: Props) {
  const row = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const reduceMotion = useReducedMotion();

  const track = () => {
    const el = row.current;
    if (!el) return;
    setAtStart(el.scrollLeft < 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  };

  const scroll = (dir: 1 | -1) =>
    row.current?.scrollBy({
      left: dir * row.current.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });

  return (
    <section className={className}>
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="font-mono text-xs tracking-wider text-jump-deep">{label}</p>
          <h2 className="font-display text-notice text-sumi mt-3">{title}</h2>
        </div>
        {cards && cards.length > 5 && (
          <div className="hidden lg:flex gap-2">
            <Arrow dir="left" disabled={atStart} onClick={() => scroll(-1)} />
            <Arrow dir="right" disabled={atEnd} onClick={() => scroll(1)} />
          </div>
        )}
      </div>
      {/* The top padding leaves room for the hover lift, the row clips anything above it */}
      <div
        ref={row}
        onScroll={track}
        aria-busy={!cards}
        className="flex gap-x-6 mt-2 pt-2 -mb-2 pb-2 -mx-6 px-6 scroll-px-6 lg:-mx-2 lg:px-2 lg:scroll-px-2 overflow-x-auto snap-x snap-mandatory scrollbar-none"
      >
        {!cards && [0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="shrink-0 w-[42%] sm:w-[30%] lg:w-[calc((100%-6rem)/5)]"
          >
            <div className="aspect-2/3 bg-tone/20" />
            <div className="h-10.5 mt-3 flex flex-col justify-center gap-2.5">
              <div className="h-3 w-full bg-tone/20" />
              <div className="h-3 w-1/2 bg-tone/20" />
            </div>
            {tagged && (
              <div className="h-4 mt-1 flex items-center">
                <div className="h-3 w-1/3 bg-tone/20" />
              </div>
            )}
          </div>
        ))}
        {cards?.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            onClick={onOpen}
            ref={preloadOnScreen(c.slug)}
            onPointerEnter={() => prefetchSeriesDetail(c.slug, c.season)}
            onFocus={() => prefetchSeriesDetail(c.slug, c.season)}
            className="group block shrink-0 w-[42%] sm:w-[30%] lg:w-[calc((100%-6rem)/5)] snap-start"
          >
            <div className="spine relative aspect-2/3 bg-tone/30 overflow-hidden ring-1 ring-transparent group-hover:ring-sumi transition duration-200 group-hover:-translate-y-1">
              {c.coverUrl && (
                <img
                  {...cover(c.coverUrl, [300, 600], SIZES)}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <p className="font-body text-sm text-sumi group-hover:text-jump-deep mt-3 leading-normal">
              {c.title}
            </p>
            {c.tag && (
              <p className="font-mono text-xs tracking-wider text-jump-deep mt-1">
                {c.tag}
              </p>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}
