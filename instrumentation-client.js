import posthog from "posthog-js";
import { getPostHogConfig, shouldEnableAnalytics } from "./app/lib/analytics";

if (typeof window !== "undefined") {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (
    shouldEnableAnalytics({
      env: process.env.NODE_ENV,
      hostname: window.location.hostname,
      key,
    })
  ) {
    try {
      posthog.init(
        key.trim(),
        getPostHogConfig({
          host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
          region: process.env.NEXT_PUBLIC_POSTHOG_REGION,
        }),
      );
    } catch {
      // Analytics initialization must never interfere with page rendering.
    }
  }
}
