import { portfolio } from "@/app/data/portfolio";
import { EmailCopy } from "@/app/ui/Widgets";
import IntroRoleFlip from "./IntroRoleFlip";
import VisitorCount from "./VisitorCount";

export default function IntroSection() {
  return (
    <header className="home-intro">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[19.6px] leading-[1.4] font-medium tracking-[-0.035em]">
            {portfolio.name}
          </h1>
          <IntroRoleFlip fallbackRole={portfolio.role} />
        </div>
        <VisitorCount />
      </div>
      <div className="mt-7.5">
        <h2 className="text-[15.7px] leading-[1.6] font-medium">Currently</h2>
        <p className="mt-1.75 text-muted-foreground">{portfolio.currently}</p>
      </div>
      <EmailCopy />
    </header>
  );
}
