import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PortfolioDock from "@/app/components/Dock";
import SupportInteractive from "@/app/components/support/SupportInteractive";
import { portfolio } from "@/app/data/portfolio";

export const metadata = {
  title: "Support",
  description: `Support open-source libraries and projects by ${portfolio.name}.`,
  alternates: { canonical: "/support" },
};

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-background text-[15.7px] leading-[1.64] tracking-[-0.025em] text-foreground [font-family:var(--font-geist)] max-[480px]:text-[15.5px]">
      <main
        id="main"
        className="mx-auto w-[min(800px,calc(100%-50px))] pt-24.75 pb-40 max-[700px]:pt-13.5"
      >
        <header className="mb-10">
          <Link
            href="/"
            className="ui-nudge mb-7 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={12} /> back home
          </Link>
          <p className="mb-3 text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
            Support / Open source
          </p>
          <h1 className="text-[clamp(32px,6vw,48px)] leading-[1.15] font-medium tracking-[-.055em]">
            Back the builds.
          </h1>
          <p className="mt-3 max-w-140 text-sm text-muted-foreground">
            No paywalls or ads — if my work helped you, try StateGlyph, star a
            repo, or say hello.
          </p>
        </header>

        <SupportInteractive portfolio={portfolio} />
      </main>
      <PortfolioDock />
    </div>
  );
}
