import type { NextConfig } from 'next';

const storeApiOrigin = (
  process.env.STORE_API_ORIGIN ?? 'http://localhost:3000'
).replace(/\/+$/, '');

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/backend/:path*',
        destination: `${storeApiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
