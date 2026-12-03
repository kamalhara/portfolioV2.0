import Link from "next/link";
import ProjectTypeBadge from "@/app/components/ProjectTypeBadge";
import StateglyphDownloadsBadge from "@/app/components/StateglyphDownloadsBadge";
import ProjectHoverPreview from "@/app/components/home/ProjectHoverPreview";
import {
  ProjectsHoverItem,
  ProjectsHoverList,
} from "@/app/components/home/ProjectsHoverList";
import { mainProjects } from "@/app/data/project";
import { projectSummaries } from "@/app/data/portfolio";

const previewProjects = mainProjects.slice(0, 3);

export default function ProjectsSection() {
  return (
    <section
      className="relative z-10 mt-15.5 scroll-mt-8 max-[700px]:mt-14.75"
      id="projects"
      aria-labelledby="projects-heading"
    >
      <h2
        className="mb-6.25 text-[15.7px] leading-[1.6] font-medium tracking-[-0.025em]"
        id="projects-heading"
      >
        Projects
      </h2>
      <ProjectsHoverList>
        {previewProjects.map((project) => {
          const screenshot = project.screenshot?.[2] ?? project.screenshot?.[0];
          const previewImage =
            project.cover ?? (screenshot && `/${screenshot}`);

          return (
            <ProjectsHoverItem
              key={project.slug}
              id={project.slug}
              preview={
                previewImage && (
                  <ProjectHoverPreview project={project} src={previewImage} />
                )
              }
            >
              <Link
                href={`/project/${project.slug}`}
                className="ui-nudge relative z-10 block w-fit max-w-full"
                data-ph-capture-attribute-action="project-open"
                data-ph-capture-attribute-project={project.slug}
                data-ph-capture-attribute-location="home"
              >
                <span className="flex flex-wrap items-center gap-2.25 text-foreground transition-colors">
                  {project.title}
                  <ProjectTypeBadge
                    type={project.type}
                    className="font-semibold"
                  />
                  {project.slug === "stateglyph" && (
                    <StateglyphDownloadsBadge />
                  )}
                </span>
                <span className="block text-muted-foreground transition-colors group-hover:text-[#a19e99] group-focus-within:text-[#a19e99]">
                  {projectSummaries[project.slug] ?? project.description}
                </span>
              </Link>
            </ProjectsHoverItem>
          );
        })}
      </ProjectsHoverList>
      <Link
        href="/project"
        className="ui-nudge mt-7 inline-block text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        data-ph-capture-attribute-action="projects-index"
        data-ph-capture-attribute-location="home"
      >
        more projects
      </Link>
    </section>
  );
}
