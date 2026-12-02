import Link from "next/link";
import { getSession } from "@/server/session";
import { AssistantExamples, LandingNav, Reveal } from "@/components/marketing/landing-client";
import { HeroHeadline } from "@/components/marketing/motion";
import { LogoMarquee, MCP_CLIENTS } from "@/components/ui/logo-marquee";
import { Logo, LogoMark } from "@/components/brand/logo";
import { CollectionsPreview, LibraryPreview, SavedWebsitePreview, SearchPreview } from "@/components/marketing/app-previews";

const features = [
  {
    title: "Save what caught your eye",
    description: "Paste a link to save a site. Add a note about what you liked and revisit the page’s screenshot later.",
    Preview: SavedWebsitePreview,
  },
  {
    title: "Organize sites into collections",
    description: "Group sites by project, topic, or style. Keep a collection for your next redesign and another for things you want to explore later.",
    Preview: CollectionsPreview,
  },
  {
    title: "Find a site by what you remember",
    description: "Search by title, domain, description, or your own notes. Narrow the results to a collection when you know where you saved it.",
    Preview: SearchPreview,
  },
];

export default async function Landing() {
  const session = await getSession();
  const libraryHref = session ? "/app" : "/sign-up";
  const cta = (
    <Link href={libraryHref} className="inline-flex h-11 items-center rounded-full bg-[#F4F1EA] px-6 text-[15px] font-medium text-[#111111] transition-colors hover:bg-[#E6D5B8]">
      {session ? "Open your library" : "Create your library"}
    </Link>
  );

  return (
    <div className="trove-landing dark relative overflow-x-clip bg-background text-foreground">
      <LandingNav signedIn={!!session} />

      <section className="trove-hero-backdrop relative px-4 pb-24 pt-28 md:pt-44">
        <div className="relative mx-auto grid max-w-[1420px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-1 gap-y-6 text-center lg:grid-cols-[minmax(0,1fr)_40rem_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_48rem_minmax(0,1fr)]">
          <h1 className="col-span-3 row-start-1 text-balance text-[44px] font-medium leading-[1.02] tracking-[-0.045em] md:text-[64px] lg:col-span-1 lg:col-start-2 xl:text-[76px]">
            <HeroHeadline lines={["Save the sites you like.", "Find them again."]} />
          </h1>
          <Reveal delay={0.6} className="col-start-2 row-start-2 justify-self-center lg:mt-3">
            {cta}
          </Reveal>
          <div aria-hidden="true" className="trove-hero-art col-start-1 row-start-2 justify-self-end lg:row-span-2 lg:row-start-1 lg:translate-y-3">
            <div className="trove-hero-art-back" />
            <div className="trove-hero-art-page trove-hero-art-browser">
              <span />
            </div>
          </div>
          <div aria-hidden="true" className="trove-hero-art col-start-3 row-start-2 lg:row-span-2 lg:row-start-1 lg:-translate-y-2">
            <div className="trove-hero-art-back" />
            <div className="trove-hero-art-page trove-hero-art-saved">
              <span />
            </div>
          </div>
        </div>
        <div className="relative mx-auto mt-16 max-w-[1080px] md:mt-20">
          <LibraryPreview />
        </div>
      </section>

      <section id="features" aria-label="Features" className="scroll-mt-20 border-t px-4 py-20 md:py-28">
        <div className="mx-auto grid max-w-[1080px] gap-20 md:gap-28">
          {features.map(({ title, description, Preview }, index) => (
            <Reveal key={title} className="grid items-center gap-7 md:grid-cols-5 md:gap-12">
              <div className={index % 2 === 0 ? "md:col-span-2" : "md:order-last md:col-span-2"}>
                <h2 className="text-balance text-[30px] font-medium leading-[1.08] tracking-[-0.035em] md:text-[40px]">{title}</h2>
                <p className="mt-4 max-w-md text-[16px] leading-7 text-muted-foreground">{description}</p>
              </div>
              <div className="flex justify-center rounded-2xl border bg-muted/35 p-3 md:col-span-3 md:p-5">
                <Preview />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="mcp" className="scroll-mt-20 border-t border-dashed px-4 pt-24 md:pt-32">
        <div className="mx-auto max-w-[1080px]">
          <Reveal className="max-w-xl">
            <h2 className="text-[34px] font-medium leading-[1.06] tracking-[-0.035em] md:text-[46px]">Trove MCP</h2>
            <p className="mt-4 text-[17px] leading-7 text-muted-foreground">Connect a compatible AI agent so it can use the sites you like as design references when building your website.</p>
          </Reveal>
          <Reveal delay={0.1} className="mt-12">
            <AssistantExamples />
          </Reveal>
          <Reveal delay={0.1} className="mt-16">
            <LogoMarquee logos={MCP_CLIENTS} />
          </Reveal>
        </div>
      </section>

      <section className="px-4 pb-28 pt-16 md:pb-36 md:pt-20">
        <Reveal className="relative mx-auto max-w-2xl text-center">
          <div className="trove-closing-mark" aria-hidden="true">
            <LogoMark className="h-auto w-[clamp(10rem,24vw,14rem)]" />
          </div>
          {cta}
        </Reveal>
      </section>

      <footer className="border-t px-4 py-8">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-4 text-[13px] text-muted-foreground">
          <Logo className="trove-wordmark text-foreground" />
          <p className="tabular">© 2026 Trove</p>
        </div>
      </footer>
    </div>
  );
}
