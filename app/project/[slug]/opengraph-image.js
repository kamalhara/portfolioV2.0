import { ImageResponse } from "next/og";
import { portfolio, projectSummaries } from "@/app/data/portfolio";
import { projects } from "@/app/data/project";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export default async function ProjectOpenGraphImage({ params }) {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug);
  const title = project?.title ?? portfolio.name;
  const type = project?.type ?? "Project";
  const summary =
    projectSummaries[slug] ?? project?.description ?? portfolio.role;
  const tags = (project?.technologies ?? "")
    .split(" · ")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#111110",
        color: "#e9e8e4",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          color: "#a19e99",
          fontSize: 22,
        }}
      >
        <span>{portfolio.name}</span>
        <span>{type}</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            fontSize: 68,
            fontWeight: 600,
            letterSpacing: "-0.04em",
            lineHeight: 1.08,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 30,
            color: "#a19e99",
            maxWidth: 960,
            lineHeight: 1.38,
          }}
        >
          {summary}
        </div>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        {tags.map((tag) => (
          <div
            key={tag}
            style={{
              border: "1px solid #2e2e2b",
              background: "#1c1c1a",
              borderRadius: 10,
              padding: "10px 18px",
              fontSize: 20,
              color: "#dfdeda",
            }}
          >
            {tag}
          </div>
        ))}
      </div>
    </div>,
    { ...size },
  );
}
