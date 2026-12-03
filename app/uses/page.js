import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PortfolioDock from "@/app/components/Dock";
import UsesInteractive from "@/app/components/uses/UsesInteractive";
import { portfolio } from "@/app/data/portfolio";
import { skillCategories } from "@/app/data/skills";

export const metadata = {
  title: "Uses",
  description: `Frameworks, tools, and engineering stack used by ${portfolio.name}.`,
  alternates: { canonical: "/uses" },
};

export default function UsesPage() {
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
            Uses / Stack &amp; tooling
          </p>
          <h1 className="text-[clamp(32px,6vw,48px)] leading-[1.15] font-medium tracking-[-.055em]">
            Tools I ship with.
          </h1>
          <p className="mt-3 max-w-140 text-sm text-muted-foreground">
            Every framework, database, and AI workflow I rely on day to day.
            Click any card to copy a summary.
          </p>
        </header>

        <UsesInteractive categories={skillCategories} />
      </main>
      <PortfolioDock />
    </div>
  );
}
