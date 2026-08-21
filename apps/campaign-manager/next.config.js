/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@jarvis/ai-core", "@jarvis/platform-data-client"],
};

module.exports = nextConfig;
