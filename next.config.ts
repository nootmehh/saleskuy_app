import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true, // Disable image optimization temporarily to fix the issue
  },
};

export default nextConfig;
