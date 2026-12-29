import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {},
};

const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString()

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  additionalPrecacheEntries: [
    { url: "/offline", revision: "respira-offline-v1" },
    { url: "/plan", revision },
    { url: "/report", revision },
  ],
});

export default withSerwist(nextConfig);
