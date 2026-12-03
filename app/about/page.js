import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import PortfolioDock from "@/app/components/Dock";
import AboutInteractive from "@/app/components/home/AboutInteractive";
import DoodleSignature from "@/app/components/home/DoodleSignature";
import ExperienceExpandableCard from "@/app/components/home/ExperienceExpandableCard";
import AboutTimelineInteractive from "@/app/components/about/AboutTimelineInteractive";
import LinkPreview from "@/app/components/ui/LinkPreview";
import { assistantFacts } from "@/app/data/assistantFacts";
import { experiences } from "@/app/data/experience";
import { portfolio } from "@/app/data/portfolio";

export const metadata = {
  title: "About",
  description: `Background, experience, and engineering principles of ${portfolio.name}.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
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
            About / {assistantFacts.location}
          </p>
          <h1 className="max-w-165 text-[clamp(32px,6vw,48px)] leading-[1.15] font-medium tracking-[-.055em]">
            {portfolio.aboutHeading}
          </h1>
          <p className="mt-4 max-w-165 text-muted-foreground">
            {portfolio.about}
          </p>
          <p className="mt-3 max-w-165 text-muted-foreground">
            {portfolio.aboutDetail}
          </p>
          <DoodleSignature />
        </header>

        <section className="mt-12" aria-labelledby="about-timeline-heading">
          <h2
            id="about-timeline-heading"
            className="mb-4 text-[15.7px] leading-[1.6] font-medium tracking-[-0.025em]"
          >
            Journey
          </h2>
          <AboutTimelineInteractive />
        </section>

        <section className="mt-14" aria-labelledby="about-craft-heading">
          <h2
            id="about-craft-heading"
            className="mb-2 text-[15.7px] leading-[1.6] font-medium tracking-[-0.025em]"
          >
            How I think &amp; build
          </h2>
          <AboutInteractive highlights={portfolio.aboutHighlights} />
        </section>

        <section className="mt-14" aria-labelledby="about-experience-heading">
          <h2
            id="about-experience-heading"
            className="mb-5 text-[15.7px] leading-[1.6] font-medium tracking-[-0.025em]"
          >
            Experience
          </h2>
          <div className="space-y-2">
            {experiences.map((experience) => (
              <ExperienceExpandableCard
                key={experience.company}
                experience={experience}
              />
            ))}
          </div>
        </section>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-4 [font-family:var(--font-geist-mono)]">
            <LinkPreview
              title="GitHub"
              handle="@kamalhara"
              description="Open-source packages, web apps, and mobile repos."
              icon={<FaGithub size={12} />}
            >
              <a
                href={portfolio.github}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-foreground"
              >
                GitHub
              </a>
            </LinkPreview>
            <LinkPreview
              title="LinkedIn"
              handle="in/kamalveer-singh"
              description="Experience, education, and full-stack profile."
              icon={<FaLinkedin size={12} />}
            >
              <a
                href={portfolio.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-foreground"
              >
                LinkedIn
              </a>
            </LinkPreview>
            <LinkPreview
              title="Résumé PDF"
              handle="kamalveer-singh-resume.pdf"
              description="Open one-page PDF in a new tab."
              icon={<FileText size={12} />}
            >
              <a
                href={portfolio.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Résumé
              </a>
            </LinkPreview>
          </div>
          <Link
            href="/uses"
            className="underline underline-offset-4 hover:text-foreground"
          >
            Explore stack &amp; uses →
          </Link>
        </footer>
      </main>
      <PortfolioDock />
    </div>
  );
}
