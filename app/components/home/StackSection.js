import { skillCategories } from "@/app/data/skills";

export default function StackSection() {
  return (
    <section
      className="mt-15.5 scroll-mt-8 max-[700px]:mt-14.75"
      id="stack"
      aria-labelledby="stack-heading"
    >
      <h2
        className="mb-6.25 text-[15.7px] leading-[1.6] font-medium tracking-[-0.025em]"
        id="stack-heading"
      >
        Tech Stack
      </h2>
      <div className="divide-y divide-border/60 border-y border-border/60">
        {skillCategories.map((category) => (
          <div
            key={category.title}
            className="grid grid-cols-[108px_1fr] items-baseline gap-x-4 gap-y-2 py-3 max-[540px]:grid-cols-1"
          >
            <h3 className="text-[11.5px] tracking-[0.02em] text-muted-foreground [font-family:var(--font-geist-mono)]">
              {category.title}
            </h3>
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {category.skills.map((skill) => (
                <li
                  key={skill.name}
                  className="inline-flex items-center gap-1.5 text-[13px] leading-[1.6] whitespace-nowrap text-foreground/85 transition-colors hover:text-foreground"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center text-muted-foreground"
                  >
                    {skill.icon}
                  </span>
                  <span>{skill.name}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
