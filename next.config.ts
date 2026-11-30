import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CI runs `npm run typecheck` separately; skip the duplicate build-time check.
  typescript: { ignoreBuildErrors: true },
  images: {
    remotePatterns: [
      {
        hostname: '*'
      }
    ]
  }
};

export default nextConfig;
