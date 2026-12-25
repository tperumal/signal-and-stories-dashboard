import type { NextConfig } from "next";

// Addresses from the first version, so old links still land somewhere useful.
const moved: Record<string, string> = {
  "/housing": "/signals/homes",
  "/labor": "/signals/jobs",
  "/inflation": "/signals/prices",
  "/consumer": "/signals/spending",
  "/gdp": "/",
  "/signup": "/login",
};

const nextConfig: NextConfig = {
  redirects: async () =>
    Object.entries(moved).map(([source, destination]) => ({ source, destination, permanent: false })),
};

export default nextConfig;
