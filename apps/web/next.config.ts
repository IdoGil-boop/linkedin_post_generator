import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@linkedin-agent/db",
    "@linkedin-agent/shared",
    "@linkedin-agent/encryption",
    "@linkedin-agent/linkedin-sdk",
    "@linkedin-agent/gemini-sdk",
  ],
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
