/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: false, // desativado: SWC (binario nativo) exige AVX, incompativel com CPUs antigas (ex: Core 2 Duo)
  transpilePackages: ["@jarvis/ai-core", "@jarvis/platform-data-client"],
};

module.exports = nextConfig;
