import Image from "next/image";
import Link from "next/link";
import { getSession } from "@/server/session";
import { MeshGradient } from "@/components/marketing/mesh-gradient";
import { AssistantExamples, LandingNav, Reveal } from "@/components/marketing/landing-client";
import { HeroHeadline } from "@/components/marketing/motion";
import { LogoMarquee, MCP_CLIENTS } from "@/components/ui/logo-marquee";
import { Logo } from "@/components/brand/logo";

const features = [
  {
    title: "Save what caught your eye",
    description: "Paste a link to save a site. Add a note about what you liked and revisit the page’s screenshot later.",
    screenshot: "/marketing/saved-website.webp",
    width: 784,
    height: 880,
    alt: "A saved website in Trove with its screenshot and a note about the design",
  },
  {
    title: "Organize sites into collections",
    description: "Group sites by project, topic, or style. Keep a collection for your next redesign and another for things you want to explore later.",
    screenshot: "/marketing/collections.webp",
    width: 956,
    height: 540,
    alt: "Design References and SaaS Products on the Trove Collections screen",
  },
  {
    title: "Find a site by what you remember",
    description: "Search by title, domain, description, or your own notes. Narrow the results to a collection when you know where you saved it.",
    screenshot: "/marketing/search.webp",
    width: 956,
    height: 525,
    alt: "A Trove search for pricing that matches a note on a saved website",
  },
];

export default async function Landing() {
  const session = await getSession();
  const libraryHref = session ? "/app" : "/sign-up";
  const cta = (
    <Link href={libraryHref} className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-[15px] font-medium text-background transition-transform hover:-translate-y-px">
      {session ? "Open your library" : "Create your library"}
    </Link>
  );

  return (
    <div className="relative overflow-x-clip bg-background">
      <LandingNav signedIn={!!session} />

      <section className="dark relative bg-background px-4 pb-24 pt-28 text-foreground md:pt-44">
        <MeshGradient className="opacity-30 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]" />
        <div className="relative mx-auto grid max-w-[1420px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-1 gap-y-6 text-center lg:grid-cols-[minmax(0,1fr)_40rem_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_48rem_minmax(0,1fr)]">
          <h1 className="col-span-3 row-start-1 text-balance text-[44px] font-medium leading-[1.02] tracking-[-0.045em] md:text-[64px] lg:col-span-1 lg:col-start-2 xl:text-[76px]">
            <HeroHeadline lines={["Save the sites you like.", "Find them again."]} />
          </h1>
          <Reveal delay={0.6} className="col-start-2 row-start-2 justify-self-center lg:mt-3">
            {cta}
          </Reveal>
          <Image
            src="/marketing/hero-browser-windows.webp"
            width={560}
            height={560}
            alt=""
            loading="eager"
            className="pointer-events-none col-start-1 row-start-2 h-auto w-full max-w-20 justify-self-end sm:max-w-28 lg:row-span-2 lg:row-start-1 lg:max-w-64 lg:translate-y-4"
          />
          <Image
            src="/marketing/hero-bookmark.webp"
            width={560}
            height={560}
            alt=""
            loading="eager"
            className="pointer-events-none col-start-3 row-start-2 h-auto w-full max-w-20 sm:max-w-28 lg:row-span-2 lg:row-start-1 lg:max-w-64 lg:-translate-y-3"
          />
        </div>
        <Reveal delay={0.8} className="relative mx-auto mt-16 max-w-[1080px] md:mt-20">
          <picture className="block overflow-hidden rounded-xl border shadow-[0_40px_80px_-40px_oklch(0.25_0.04_50/0.45)]">
            <source media="(max-width: 639px)" srcSet="/marketing/library-mobile.webp" width={430} height={700} />
            <Image src="/marketing/library-desktop.webp" width={1440} height={680} alt="The Trove library with saved websites and collections" className="h-auto w-full" loading="eager" />
          </picture>
        </Reveal>
      </section>

      <section id="features" aria-label="Features" className="scroll-mt-20 border-t px-4 py-20 md:py-28">
        <div className="mx-auto grid max-w-[1080px] gap-20 md:gap-28">
          {features.map(({ title, description, screenshot, width, height, alt }, index) => (
            <Reveal key={title} className="grid items-center gap-7 md:grid-cols-5 md:gap-12">
              <div className={index % 2 === 0 ? "md:col-span-2" : "md:order-last md:col-span-2"}>
                <h2 className="text-balance text-[30px] font-medium leading-[1.08] tracking-[-0.035em] md:text-[40px]">{title}</h2>
                <p className="mt-4 max-w-md text-[16px] leading-7 text-muted-foreground">{description}</p>
              </div>
              <div className="flex justify-center rounded-2xl border bg-muted/35 p-3 md:col-span-3 md:p-5">
                <Image src={screenshot} width={width} height={height} alt={alt} className="h-auto w-full max-w-[540px] self-center rounded-lg border shadow-sm" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="mcp" className="scroll-mt-20 border-t border-dashed bg-muted/30 px-4 py-24 md:py-32">
        <div className="mx-auto max-w-[1080px]">
          <Reveal className="max-w-xl">
            <h2 className="text-[34px] font-medium leading-[1.06] tracking-[-0.035em] md:text-[46px]">Trove MCP</h2>
            <p className="mt-4 text-[17px] leading-7 text-muted-foreground">Connect a compatible AI app so it can use the sites you like as design references when building your website.</p>
          </Reveal>
          <Reveal delay={0.1} className="mt-12">
            <AssistantExamples />
          </Reveal>
          <Reveal delay={0.1} className="mt-16">
            <LogoMarquee logos={MCP_CLIENTS} />
          </Reveal>
        </div>
      </section>

      <section className="dark relative overflow-hidden border-t bg-background px-4 py-28 text-foreground md:py-36">
        <MeshGradient className="opacity-30 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <Reveal className="relative mx-auto max-w-2xl text-center">
          <Image src="/marketing/closing-glass-arch.webp" alt="" width={720} height={480} className="mx-auto h-auto w-56 sm:w-72" />
          <div className="mt-8">{cta}</div>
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
