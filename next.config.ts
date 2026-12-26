import type { NextConfig } from "next";

// Addresses from the first version, so old links still land somewhere useful.
const moved: Record<string, string> = {
  "/housing": "/",
  "/labor": "/signals/jobs",
  "/inflation": "/signals/prices",
  "/consumer": "/signals/spending",
  "/gdp": "/signals/growth",
  "/signup": "/login",
};

const nextConfig: NextConfig = {
  redirects: async () =>
    Object.entries(moved).map(([source, destination]) => ({ source, destination, permanent: false })),
};

export default nextConfig;
