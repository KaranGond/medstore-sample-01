import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ["node:sqlite"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
