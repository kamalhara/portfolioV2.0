import { projects } from "@/app/data/project";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://kamalhara.me"
).replace(/\/$/, "");

export default function sitemap() {
  const lastModified = new Date();
  const staticRoutes = [
    { url: `${siteUrl}/`, lastModified, priority: 1 },
    { url: `${siteUrl}/project`, lastModified, priority: 0.9 },
    { url: `${siteUrl}/about`, lastModified, priority: 0.8 },
    { url: `${siteUrl}/uses`, lastModified, priority: 0.7 },
    { url: `${siteUrl}/support`, lastModified, priority: 0.6 },
  ];

  const projectRoutes = projects.map((project) => ({
    url: `${siteUrl}/project/${project.slug}`,
    lastModified,
    priority: 0.8,
  }));

  return [...staticRoutes, ...projectRoutes];
}
