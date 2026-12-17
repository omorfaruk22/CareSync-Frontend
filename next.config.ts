import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Doctor photos and user avatars can come from any host the backend or
    // the ImgBB upload returns, so allow remote images broadly.
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
};

export default nextConfig;
