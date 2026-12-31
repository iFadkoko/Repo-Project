import type { NextConfig } from 'next';

const isStatic = process.env.STATIC_EXPORT === 'true';

const nextConfig: NextConfig = {
  output: isStatic ? 'export' : undefined,
  images: {
    unoptimized: true,
  },
  trailingSlash: isStatic,
  env: {
    NEXT_PUBLIC_STATIC_EXPORT: isStatic ? 'true' : 'false',
  },
  turbopack: {
    resolveAlias: {
      canvas: './src/lib/empty-module.ts',
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
    };
    return config;
  },
  reactStrictMode: true,
};

export default nextConfig;

