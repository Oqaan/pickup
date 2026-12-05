import { useSeo } from "../useSeo";
import { LEGAL_DESCRIPTION, LEGAL_TITLE } from "../seo";

const OWNER = "Okan Altun";
const TOWN = "Vienna";
const EMAIL = "hey@pickup.moe";

const link = "text-sumi hover:text-jump-deep underline underline-offset-4";
const group =
  "font-mono text-xs tracking-widest text-ash mt-14 pt-6 border-t border-tone/50 scroll-mt-6";
const item = "font-body font-semibold text-base text-sumi mt-8";
const body = "mt-2 font-body text-base text-sumi/80 leading-relaxed";
const toc =
  "relative after:absolute after:-inset-x-1 after:-inset-y-3 hover:text-jump-deep";

export default function LegalPage() {
  useSeo({
    title: LEGAL_TITLE,
    description: LEGAL_DESCRIPTION,
    canonical: "/legal",
    noindex: true,
  });
  return (
    <main className="max-w-xl mx-auto px-6 pt-12 pb-0 text-pretty">
      <h1 className="font-display text-title text-sumi">Legal</h1>
      <p className="font-mono text-xs tracking-widest text-ash mt-3">
        LAST UPDATED DECEMBER 2026
      </p>

      <nav
        aria-label="On this page"
        className="mt-8 flex flex-wrap gap-x-3 gap-y-3 font-mono text-xs tracking-widest text-sumi"
      >
        <a href="#imprint" className={toc}>
          IMPRINT
        </a>
        <span aria-hidden="true" className="text-tone">·</span>
        <a href="#privacy" className={toc}>
          PRIVACY POLICY
        </a>
        <span aria-hidden="true" className="text-tone">·</span>
        <a href="#rights" className={toc}>
          YOUR RIGHTS
        </a>
      </nav>

      <h2
        id="imprint"
        className="font-display text-section text-sumi mt-12 scroll-mt-6"
      >
        Imprint
      </h2>
      <p className="font-mono text-xs tracking-widest text-ash mt-2">
        OFFENLEGUNG GEMÄSS § 25 MEDIENGESETZ (DISCLOSURE UNDER THE AUSTRIAN
        MEDIA ACT)
      </p>

      <dl className="mt-6 space-y-4 font-body text-base text-sumi/80 leading-relaxed">
        <div>
          <dt className="font-mono text-xs tracking-widest text-ash">
            MEDIA OWNER
          </dt>
          <dd className="mt-1">
            {OWNER}, {TOWN}, Austria
          </dd>
        </div>
        <div>
          <dt className="font-mono text-xs tracking-widest text-ash">
            CONTACT
          </dt>
          <dd className="mt-1">
            <a href={`mailto:${EMAIL}`} className={link}>
              {EMAIL}
            </a>
          </dd>
        </div>
        <div>
          <dt className="font-mono text-xs tracking-widest text-ash">
            PURPOSE
          </dt>
          <dd className="mt-1">
            A private, non-commercial website that shows where to continue
            reading a manga after its anime adaptation.
          </dd>
        </div>
      </dl>

      <h2
        id="privacy"
        className="font-display text-section text-sumi mt-16 scroll-mt-6"
      >
        Privacy policy
      </h2>

      <div className="mt-6 space-y-6 font-body text-base text-sumi/80 leading-relaxed">
        <p>
          The person responsible for this website is {OWNER}, {TOWN}, Austria.
          You can reach me at{" "}
          <a href={`mailto:${EMAIL}`} className={link}>
            {EMAIL}
          </a>
          .
        </p>

        <p>
          pickup has no accounts, sets no cookies and does not track you across
          sites. Still, any website needs a few services to reach you, and those
          see some data. This is all of it.
        </p>
      </div>

      <h3 className={group}>SERVICES THAT SEE YOUR REQUEST</h3>
      <h4 className={item}>Hosting</h4>
      <p className={body}>
        The site is served by Vercel Inc. (USA). To deliver a page, Vercel
        processes your IP address, your browser and device details and the
        address you requested, and keeps short-lived server logs for security
        and troubleshooting.
      </p>
      <h4 className={item}>Series data</h4>
      <p className={body}>
        Your browser loads the series data from api.pickup.moe, which runs on
        Railway (Railway Corporation, USA). To block abuse, your IP address is
        held in memory for up to a minute to count requests. It is not written
        to a database or log.
      </p>
      <h4 className={item}>Series suggestions</h4>
      <p className={body}>
        When you press “Suggest it”, only your search term is sent to
        api.pickup.moe, which passes it on to a private Discord channel (Discord
        Inc., USA) so I see it. Your IP address and other details are not sent
        along.
      </p>
      <h4 className={item}>Cover images</h4>
      <p className={body}>
        Covers are delivered by Cloudinary Inc. (USA), which receives your IP
        address and browser details like any image host does.
      </p>
      <h4 className={item}>Visitor statistics</h4>
      <p className={body}>
        To see which pages get used, the site runs Vercel Web Analytics. It
        counts page views with the page address, the referring site, your
        country and your browser, operating system and device type. It sets no
        cookies. Visits are told apart by a hash of the request that is thrown
        away after 24 hours, so you can't be recognised on a later day or on
        other websites.
      </p>
      <h4 className={item}>Fonts</h4>
      <p className={body}>
        All fonts are served from pickup.moe itself. Nothing is loaded from
        Google or other font services.
      </p>

      <h3 className={group}>ON YOUR DEVICE</h3>
      <h4 className={item}>Browser storage</h4>
      <div className={`${body} space-y-6`}>
        <p>
          So the list is where you left it when you come back from a series, the
          site saves your scroll position in your browser's session storage. It
          is gone when you close the tab.
        </p>
        <p>
          The season you last picked for each series and the last few series you
          opened are kept in your browser's local storage, so the site can open
          on your season and list them in the search. This stays until you clear
          your browser data.
        </p>
        <p>Neither ever leaves your device or is sent to the server.</p>
      </div>

      <h3 className={group}>OUTSIDE PICKUP</h3>
      <h4 className={item}>Links to other sites</h4>
      <p className={body}>
        Reading links, GitHub, Discord, MyAnimeList and MangaDex are only
        contacted when you click a link to them. From then on their own privacy
        policies apply. Issues you open on GitHub are public.
      </p>
      <h4 className={item}>If you email me</h4>
      <p className={body}>
        If you email me, I use your address and message only to answer you and
        delete them once the conversation is over.
      </p>

      <h3 id="rights" className={group}>
        YOUR RIGHTS
      </h3>
      <h4 className={item}>Legal basis and transfers</h4>
      <p className={body}>
        The processing above is based on Art. 6(1)(f) GDPR, the legitimate
        interest in running a working and secure website. Transfers to the USA
        rely on the EU-US Data Privacy Framework where the provider is
        certified, and on the European Commission's standard contractual clauses
        otherwise.
      </p>
      <h4 className={item}>Your rights</h4>
      <p className={body}>
        You have the right to access, rectification, erasure, restriction of
        processing, data portability and to object (Art. 15 to 21 GDPR). Just
        write to{" "}
        <a href={`mailto:${EMAIL}`} className={link}>
          {EMAIL}
        </a>
        . You can also complain to the Austrian Data Protection Authority
        (Datenschutzbehörde, Barichgasse 40–42, 1030 Vienna,{" "}
        <a
          href="https://www.dsb.gv.at"
          target="_blank"
          rel="noreferrer"
          className={link}
        >
          dsb.gv.at
        </a>
        ).
      </p>
    </main>
  );
}
