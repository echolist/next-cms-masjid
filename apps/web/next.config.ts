import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // monorepo: lockfile ada di root D:\react\nextBlog, bukan di apps/web
    root: "D:/react/nextBlog",
  },
};

export default nextConfig;
