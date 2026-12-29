import { assistantFacts } from "../../app/data/assistantFacts.js";
import { portfolio } from "../../app/data/portfolio.js";
import { projects } from "../../app/data/project.js";
import { experiences } from "../../app/data/experience.js";
import {
  mergedPullRequests,
  openSourceProfile,
  openSourceRepos,
} from "../../app/data/openSource.js";

export type KnowledgeLink = {
  label: string;
  href: string;
};

export type KnowledgeSection = {
  id: string;
  title: string;
  text: string;
  links: KnowledgeLink[];
};

function joinFacts(facts: Array<string | null | undefined>): string {
  return facts.filter((fact): fact is string => Boolean(fact)).join(" ");
}

const profileSections: KnowledgeSection[] = [
  {
    id: "about",
    title: "About Kamalveer",
    text: joinFacts([
      `Name: ${portfolio.name}.`,
      `Preferred short name: ${assistantFacts.preferredName}.`,
      `Role: ${portfolio.role}.`,
      portfolio.currently,
      portfolio.about,
    ]),
    links: [],
  },
  {
    id: "age",
    title: "Age and birth year",
    text: `${portfolio.name} was ${assistantFacts.ageAsOf} and was born in ${assistantFacts.birthYear}. Do not calculate a current age without his full date of birth.`,
    links: [],
  },
  {
    id: "location",
    title: "Location",
    text: `${portfolio.name} is based in ${assistantFacts.location}.`,
    links: [],
  },
  {
    id: "education",
    title: "Education",
    text: `${portfolio.name} is ${assistantFacts.education}.`,
    links: [],
  },
  {
    id: "languages",
    title: "Spoken and programming languages",
    text: `Spoken languages: ${assistantFacts.languages.join(", ")}. Primary programming languages: ${assistantFacts.programmingLanguages.join(", ")}.`,
    links: [],
  },
  {
    id: "time-zones",
    title: "Time zone coordination",
    text: assistantFacts.timeZones,
    links: [],
  },
  ...Object.entries(assistantFacts.skills).map(([category, skills]) => ({
    id: `skills:${category}`,
    title: `${category} skills`,
    text: `${portfolio.name}'s ${category} skills include ${skills.join(", ")}.`,
    links: [{ label: "Technical skills", href: "/#stack" }],
  })),
  {
    id: "strengths",
    title: "Strengths",
    text: `${portfolio.name} identifies ${assistantFacts.strengths.join(", ")} as his strongest areas. StateGlyph, Spotus, and Productify are examples in his portfolio.`,
    links: [{ label: "Projects", href: "/project" }],
  },
  {
    id: "interests",
    title: "Project interests",
    text: `${portfolio.name} enjoys ${assistantFacts.interests.join(", ")}. These are interests and services he is open to discussing, not claims that every category is a completed production project.`,
    links: [{ label: "Projects", href: "/project" }],
  },
  {
    id: "end-to-end-delivery",
    title: "End-to-end and solo app delivery",
    text: assistantFacts.delivery,
    links: [{ label: "Projects", href: "/project" }],
  },
  {
    id: "showcase-projects",
    title: "Recruiter showcase projects",
    text: `Kamal's recommended showcase projects, in order: ${assistantFacts.showcaseProjects
      .map((item, index) => {
        const project = projects.find(
          (candidate) => candidate.slug === item.slug,
        );
        return `${index + 1}. ${project?.title ?? item.slug}: ${item.reason}`;
      })
      .join(
        "; ",
      )}. These are portfolio highlights based on featured work, not measured rankings.`,
    links: assistantFacts.showcaseProjects.slice(0, 3).map((item) => ({
      label:
        projects.find((project) => project.slug === item.slug)?.title ??
        item.slug,
      href: `/project/${item.slug}`,
    })),
  },
  ...Object.entries(assistantFacts.projectAssessments).map(([slug, text]) => ({
    id: `assessment:${slug}`,
    title: `${projects.find((project) => project.slug === slug)?.title ?? slug} portfolio assessment`,
    text,
    links: [
      {
        label: projects.find((project) => project.slug === slug)?.title ?? slug,
        href: `/project/${slug}`,
      },
    ],
  })),
  {
    id: "why-hire",
    title: "Why hire Kamal",
    text: `Based on his portfolio, ${portfolio.name} can contribute across web and mobile interfaces, APIs, and product design. He completed a remote, part-time internship and has public project examples. Specific role fit should be discussed with him.`,
    links: [{ label: "Projects", href: "/project" }],
  },
  {
    id: "goals",
    title: "Career goals",
    text: assistantFacts.goals,
    links: [],
  },
  {
    id: "talmee-next-step",
    title: "Why Kamal is seeking a new role after Talmee",
    text: assistantFacts.talmeeNextStep,
    links: [{ label: "Contact Kamal", href: `mailto:${portfolio.email}` }],
  },
  {
    id: "opportunities",
    title: "Opportunities and availability",
    text: assistantFacts.opportunities,
    links: [{ label: "Contact Kamal", href: `mailto:${portfolio.email}` }],
  },
  {
    id: "freelance",
    title: "Freelance services",
    text: assistantFacts.freelance,
    links: [{ label: "Contact Kamal", href: `mailto:${portfolio.email}` }],
  },
  {
    id: "contact",
    title: "Contact and profiles",
    text: `Contact ${portfolio.name} at ${portfolio.email}. His GitHub and LinkedIn profiles are linked in the portfolio.`,
    links: [
      { label: "Email", href: `mailto:${portfolio.email}` },
      { label: "GitHub", href: portfolio.github },
      { label: "LinkedIn", href: portfolio.linkedin },
    ],
  },
  {
    id: "resume",
    title: "Resume",
    text: `${portfolio.name}'s public resume summarizes full-stack and mobile work, including React, Next.js, React Native, Node.js, Express, PostgreSQL, MongoDB, REST APIs, and authentication. His Talmee internship ran February to August 2026.`,
    links: [{ label: "Download resume", href: portfolio.resume }],
  },
];

const experienceSections: KnowledgeSection[] = experiences.map(
  (experience) => ({
    id: `experience:${experience.company.toLowerCase().replaceAll(" ", "-")}`,
    title: `${experience.role} at ${experience.company}`,
    text: joinFacts([
      `Company: ${experience.company}.`,
      `Role: ${experience.role}.`,
      `Dates: ${experience.duration}.`,
      `Technologies: ${experience.skills.join(", ")}.`,
      experience.description,
    ]),
    links: experience.link
      ? [{ label: experience.company, href: experience.link }]
      : [],
  }),
);

const projectSections: KnowledgeSection[] = projects.flatMap(
  (project): KnowledgeSection[] => {
    const links: KnowledgeLink[] = [
      { label: "Portfolio page", href: `/project/${project.slug}` },
    ];

    if (project.code) {
      links.push({ label: "Source code", href: project.code });
    }

    if ("live" in project && project.live) {
      links.push({ label: "Live project", href: project.live });
    }

    return [
      {
        id: `project:${project.slug}`,
        title: `${project.title} overview`,
        text: joinFacts([
          `Project: ${project.title}.`,
          project.description,
          project.overview,
        ]),
        links,
      },
      {
        id: `technology:${project.slug}`,
        title: `${project.title} technologies`,
        text: joinFacts([
          `Project: ${project.title}.`,
          project.frontEnd && `Frontend: ${project.frontEnd}.`,
          project.backEnd && `Backend: ${project.backEnd}.`,
          `Technologies: ${project.technologies}.`,
        ]),
        links,
      },
      {
        id: `features:${project.slug}`,
        title: `${project.title} features and solutions`,
        text: joinFacts([
          `Project: ${project.title}.`,
          ...project.keyFeatures.map((feature) => `${feature}.`),
        ]),
        links,
      },
    ];
  },
);

const openSourceSections: KnowledgeSection[] = [
  {
    id: "open-source:overview",
    title: "Open source contributions",
    text: `${portfolio.name} (${openSourceProfile.username}) has ${openSourceProfile.stats.totalMergedPrs} merged pull requests (${openSourceProfile.stats.upstreamMergedPrs} upstream across ${openSourceRepos
      .filter((repo) => repo.scope === "upstream")
      .map((repo) => repo.nameWithOwner)
      .join(" and ")}), ${openSourceProfile.stats.publicCommitsLastYear} public commit contributions over the 12 months ending ${openSourceProfile.syncedAt}, and ${openSourceProfile.stats.publicRepos} public repositories.`,
    links: [
      { label: "Open Source", href: "/#opensource" },
      { label: "GitHub", href: openSourceProfile.profileUrl },
    ],
  },
  ...openSourceRepos.map((repo) => {
    const repoPrs = mergedPullRequests.filter(
      (pr) => pr.repo === repo.nameWithOwner,
    );
    return {
      id: `open-source:${repo.name.toLowerCase()}`,
      title: `Open source: ${repo.nameWithOwner}`,
      text: joinFacts([
        `Repository: ${repo.nameWithOwner} (${repo.role}, ${repo.stars} stars as of ${openSourceProfile.syncedAt}).`,
        repo.contributionSummary,
        ...repoPrs.map((pr) => `Merged PR #${pr.number} (${pr.title}): ${pr.summary}`),
      ]),
      links: [
        { label: repo.nameWithOwner, href: repo.url },
        ...repoPrs.slice(0, 2).map((pr) => ({
          label: `PR #${pr.number}`,
          href: pr.url,
        })),
      ],
    };
  }),
];

export const knowledge: KnowledgeSection[] = [
  ...profileSections,
  ...experienceSections,
  ...openSourceSections,
  ...projectSections,
];

const versionSource = JSON.stringify(knowledge);
let versionHash = 2_166_136_261;
for (let index = 0; index < versionSource.length; index += 1) {
  versionHash = Math.imul(
    versionHash ^ versionSource.charCodeAt(index),
    16_777_619,
  );
}
export const knowledgeVersion = `${knowledge.length}-${(versionHash >>> 0).toString(16)}`;
