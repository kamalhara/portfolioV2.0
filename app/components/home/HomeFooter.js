import Link from "next/link";
import { FaGithub, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { FileText, Mail } from "lucide-react";
import LinkPreview from "@/app/components/ui/LinkPreview";
import { portfolio } from "@/app/data/portfolio";
import { animeQuotes } from "@/app/data/quotes";
import MonogramFooter from "./MonogramFooter";
import RotatingQuote from "./RotatingQuote";

/** Pick a random quote — runs once per server render (SSR/ISR). */
function getRandomQuote() {
  return animeQuotes[Math.floor(Math.random() * animeQuotes.length)];
}

export default function HomeFooter() {
  const quote = getRandomQuote();

  return (
    <footer className="mt-25 text-center max-[700px]:mt-21.25">
      <MonogramFooter />

      <RotatingQuote initialIndex={animeQuotes.indexOf(quote)} />

      <nav
        className="mt-8 flex flex-wrap justify-center gap-4 text-xs [font-family:var(--font-geist-mono)]"
        aria-label="Social links"
      >
        <LinkPreview
          title="LinkedIn"
          handle="in/kamalveer-singh"
          description="Experience, education, and full-stack profile."
          icon={<FaLinkedin size={12} />}
        >
          <a
            className="ui-nudge inline-block text-muted-foreground underline decoration-[0.5px] underline-offset-4 transition-colors hover:text-foreground"
            href={portfolio.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            data-ph-capture-attribute-action="social-click"
            data-ph-capture-attribute-platform="linkedin"
            data-ph-capture-attribute-location="footer"
          >
            LinkedIn
          </a>
        </LinkPreview>

        <LinkPreview
          title="X (Twitter)"
          handle="@hara_kamal56547"
          description="Builds, UI experiments, and shipping notes."
          icon={<FaXTwitter size={12} />}
        >
          <a
            className="ui-nudge inline-block text-muted-foreground underline decoration-[0.5px] underline-offset-4 transition-colors hover:text-foreground"
            href="https://x.com/hara_kamal56547"
            target="_blank"
            rel="noopener noreferrer"
            data-ph-capture-attribute-action="social-click"
            data-ph-capture-attribute-platform="x"
            data-ph-capture-attribute-location="footer"
          >
            X
          </a>
        </LinkPreview>

        <LinkPreview
          title="Email"
          handle={portfolio.email}
          description="Direct inbox for roles and collaborations."
          icon={<Mail size={12} />}
        >
          <a
            className="ui-nudge inline-block text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            href={`mailto:${portfolio.email}`}
            data-ph-capture-attribute-action="social-click"
            data-ph-capture-attribute-platform="email"
            data-ph-capture-attribute-location="footer"
          >
            Email
          </a>
        </LinkPreview>

        <LinkPreview
          title="GitHub"
          handle="@kamalhara"
          description="Open-source packages, web apps, and mobile repos."
          icon={<FaGithub size={12} />}
        >
          <a
            className="ui-nudge inline-block text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            href={portfolio.github}
            target="_blank"
            rel="noopener noreferrer"
            data-ph-capture-attribute-action="social-click"
            data-ph-capture-attribute-platform="github"
            data-ph-capture-attribute-location="footer"
          >
            GitHub
          </a>
        </LinkPreview>

        <LinkPreview
          title="Résumé PDF"
          handle="kamalveer-singh-resume.pdf"
          description="One-page summary of stack, Talmee, and projects."
          icon={<FileText size={12} />}
        >
          <a
            className="ui-nudge inline-block text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            href={portfolio.resume}
            target="_blank"
            rel="noopener noreferrer"
            data-ph-capture-attribute-action="resume-open"
            data-ph-capture-attribute-location="footer"
          >
            Résumé
          </a>
        </LinkPreview>
      </nav>

      <nav
        className="mt-3 flex flex-wrap justify-center gap-4 text-[11px] text-muted-foreground/85 [font-family:var(--font-geist-mono)]"
        aria-label="Site pages"
      >
        <Link href="/about" className="hover:text-foreground">
          /about
        </Link>
        <Link href="/uses" className="hover:text-foreground">
          /uses
        </Link>
        <Link href="/project" className="hover:text-foreground">
          /project
        </Link>
        <Link href="/support" className="hover:text-foreground">
          /support
        </Link>
      </nav>
    </footer>
  );
}
