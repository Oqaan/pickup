import { Link } from "react-router-dom";
import { useSeo } from "../useSeo";
import { ABOUT_DESCRIPTION, ABOUT_TITLE } from "../seo";

export default function AboutPage() {
  useSeo({
    title: ABOUT_TITLE,
    description: ABOUT_DESCRIPTION,
    canonical: "/about",
  });
  return (
    <main className="max-w-xl mx-auto px-6 pt-12 pb-0 text-pretty">
      <h1 className="font-display text-title text-sumi">About pickup</h1>

      <div className="mt-10 space-y-6 font-body text-base text-sumi/80 leading-relaxed">
        <p>
          You finish a season, you want to keep going, and the manga is right
          there. The only problem is knowing where to open it. Adaptations
          rarely stop where a volume does, and searching for the answer usually
          lands you in a four-year-old forum thread where nobody agrees.
        </p>

        <p>
          So this site does the looking up. Pick a series, say how far you got,
          and you get a chapter number. For light novels, it's the volume. Next
          to the answer are official places to read it, because pickup itself
          hosts nothing.
        </p>
      </div>

      <h2 className="font-display text-section text-sumi mt-16">
        How the data is made
      </h2>

      <div className="mt-6 space-y-6 font-body text-base text-sumi/80 leading-relaxed">
        <p>
          By hand, one series at a time. The episode list on a series wiki shows
          where each season ends, the final episode's page shows which chapters
          it covered, and the volume list turns that chapter into something you
          can actually buy.
        </p>

        <p>
          The messy cases are what make this worth building. Sometimes a finale
          animates five pages of a chapter and drops the rest. Sometimes a whole
          season goes its own way and covers nothing new at all. A single number
          can't say that, so those entries get a note instead of a confident
          wrong answer.
        </p>

        <p>
          Every series page shows when its numbers were last verified, and has a
          “Wrong? Report it” link right next to that date if you spot a mistake.
        </p>

        <p>
          Manga covers come from{" "}
          <a
            href="https://mangadex.org"
            target="_blank"
            rel="noreferrer"
            className="text-sumi hover:text-jump-deep underline underline-offset-4"
          >
            MangaDex
          </a>
          , light novel covers from their English publishers. The popularity
          ordering on the home page comes from{" "}
          <a
            href="https://myanimelist.net"
            target="_blank"
            rel="noreferrer"
            className="text-sumi hover:text-jump-deep underline underline-offset-4"
          >
            MyAnimeList
          </a>
          .
        </p>
      </div>

      <div className="mt-16 pt-8 border-t border-tone space-y-6 font-body text-base text-sumi/80 leading-relaxed">
        <p>
          pickup is a private, non-commercial project run by one person, and the
          whole thing is open source on{" "}
          <a
            href="https://github.com/Oqaan/pickup"
            target="_blank"
            rel="noreferrer"
            className="text-sumi hover:text-jump-deep underline underline-offset-4"
          >
            GitHub
          </a>
          . Who runs it and how your data is handled is on the{" "}
          <Link
            to="/legal"
            className="text-sumi hover:text-jump-deep underline underline-offset-4"
          >
            legal page
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
