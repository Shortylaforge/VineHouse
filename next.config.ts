import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  output: "export",
  basePath: isProd ? "/VineHouse" : "",
  assetPrefix: isProd ? "/VineHouse/" : undefined,
  reactStrictMode: true,
  transpilePackages: ["three"],
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
