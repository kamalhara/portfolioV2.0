import { getPostHogEndpoints } from "./app/lib/analytics.js";

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["192.168.1.75", "local://"],
  images: {
    unoptimized: true,
  },
  skipTrailingSlashRedirect: true,
  async rewrites() {
    const { ingestOrigin, assetsOrigin } = getPostHogEndpoints(
      process.env.NEXT_PUBLIC_POSTHOG_REGION,
    );

    return [
      {
        source: "/ingest/static/:path*",
        destination: `${assetsOrigin}/static/:path*`,
      },
      {
        source: "/ingest/:path*",
        destination: `${ingestOrigin}/:path*`,
      },
    ];
  },
};

export default nextConfig;
