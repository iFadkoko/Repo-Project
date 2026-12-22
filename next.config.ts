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
  reactStrictMode: true,
};

export default nextConfig;

