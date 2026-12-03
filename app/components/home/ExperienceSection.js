import { experiences } from "@/app/data/experience";
import ExperienceExpandableCard from "./ExperienceExpandableCard";

export default function ExperienceSection() {
  return (
    <section
      className="mt-15.5 scroll-mt-8 max-[700px]:mt-14.75"
      id="experience"
      aria-labelledby="experience-heading"
    >
      <h2
        className="mb-6.25 text-[15.7px] leading-[1.6] font-medium tracking-[-0.025em]"
        id="experience-heading"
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
  );
}
