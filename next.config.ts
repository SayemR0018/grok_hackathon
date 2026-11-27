import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static build: `next build` emits ./out, deployable to any static host (Vercel included).
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
