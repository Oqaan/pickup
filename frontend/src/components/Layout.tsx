import { Link, NavLink, useLocation } from "react-router-dom";
import HeaderSearch from "./HeaderSearch";

type Props = {
  children: React.ReactNode;
};

export default function Layout({ children }: Props) {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-sumi focus:text-paper focus:px-4 focus:py-3 font-mono text-xs tracking-widest"
      >
        SKIP TO CONTENT
      </a>
      <header className="relative z-30 border-b border-tone">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link
            to="/"
            className="relative after:absolute after:-inset-x-2 after:-inset-y-2.5 font-display text-section text-sumi hover:text-jump-deep"
          >
            pickup
          </Link>
          <div className="flex items-center gap-6">
            {(pathname.startsWith("/anime/") || pathname === "/browse") && (
              <HeaderSearch key={pathname} />
            )}
            <NavLink
              to="/browse"
              className={({ isActive }) =>
                `relative after:absolute after:-inset-x-2 after:-inset-y-2 font-mono text-xs tracking-widest py-1 border-y-2 border-transparent hover:text-jump-deep ${isActive ? "text-sumi border-b-jump" : "text-ash"}`
              }
            >
              LIBRARY
            </NavLink>
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `relative after:absolute after:-inset-x-2 after:-inset-y-2 font-mono text-xs tracking-widest py-1 border-y-2 border-transparent hover:text-jump-deep ${isActive ? "text-sumi border-b-jump" : "text-ash"}`
              }
            >
              ABOUT
            </NavLink>
          </div>
        </div>
      </header>

      <div id="content" tabIndex={-1} className="flex-1 pb-24 outline-none">
        {children}
      </div>

      <footer className="border-t border-tone">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-10">
            <div>
              <p className="font-body text-sm text-sumi leading-relaxed">
                pickup tells you where to start reading once you stop watching
                the anime.
              </p>
            </div>

            <div>
              <p className="font-mono text-xs tracking-widest text-ash">
                SOURCES
              </p>
              <ul className="mt-3 space-y-2 font-body text-sm text-sumi/70">
                <li>Chapter data checked by hand against series wikis</li>
                <li>
                  Cover art from{" "}
                  <a
                    href="https://mangadex.org"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sumi underline decoration-tone underline-offset-4 hover:text-jump-deep hover:decoration-jump"
                  >
                    MangaDex
                  </a>{" "}
                  and the publishers
                </li>
                <li>
                  Popularity from{" "}
                  <a
                    href="https://myanimelist.net"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sumi underline decoration-tone underline-offset-4 hover:text-jump-deep hover:decoration-jump"
                  >
                    MyAnimeList
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-xs tracking-widest text-ash">
                CONTRIBUTE
              </p>
              <ul className="mt-3 space-y-4 sm:space-y-2 font-body text-sm">
                <li>
                  <a
                    href="https://github.com/Oqaan/pickup/issues/new"
                    target="_blank"
                    rel="noreferrer"
                    className="relative after:absolute after:-inset-x-1 after:-inset-y-2 sm:after:-inset-y-1 text-sumi hover:text-jump-deep"
                  >
                    Report a wrong chapter
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/Oqaan/pickup/issues/new"
                    target="_blank"
                    rel="noreferrer"
                    className="relative after:absolute after:-inset-x-1 after:-inset-y-2 sm:after:-inset-y-1 text-sumi hover:text-jump-deep"
                  >
                    Suggest a series
                  </a>
                </li>
                <li>
                  <a
                    href="https://discord.com/users/692075007274254417"
                    target="_blank"
                    rel="noreferrer"
                    className="relative after:absolute after:-inset-x-1 after:-inset-y-2 sm:after:-inset-y-1 text-sumi hover:text-jump-deep"
                  >
                    Contact me on Discord
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/Oqaan/pickup"
                    target="_blank"
                    rel="noreferrer"
                    className="relative after:absolute after:-inset-x-1 after:-inset-y-2 sm:after:-inset-y-1 text-sumi hover:text-jump-deep"
                  >
                    Source on GitHub
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="font-mono text-xs tracking-widest uppercase text-ash mt-12 pt-6 border-t border-tone/50 flex flex-wrap gap-x-3 gap-y-3">
            <span className="w-full sm:w-auto">© 2026 pickup</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <Link
              to="/browse"
              className="relative after:absolute after:-inset-x-1 after:-inset-y-3 hover:text-jump-deep"
            >
              Library
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              to="/about"
              className="relative after:absolute after:-inset-x-1 after:-inset-y-3 hover:text-jump-deep"
            >
              About
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              to="/legal"
              className="relative after:absolute after:-inset-x-1 after:-inset-y-3 hover:text-jump-deep"
            >
              Legal
            </Link>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="w-full sm:w-auto text-balance">
              pickup hosts nothing, it only points you to the chapter
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
