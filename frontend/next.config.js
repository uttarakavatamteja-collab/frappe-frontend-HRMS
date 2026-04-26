/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { allowedOrigins: ['localhost:3000'] } },
  images: { remotePatterns: [{ protocol: 'https', hostname: '**' }] },

  // Proxy Frappe requests to avoid CORS issues during development.
  // Frontend calls to `/frappe/...` are rewritten to `http://localhost:8000/...`
  async rewrites() {
    const frappeUrl = process.env.NEXT_PUBLIC_FRAPPE_URL || 'http://localhost:8000';
    return [
      {
        source: '/frappe/:path*',
        destination: `${frappeUrl}/:path*`,
      },
    ];
  },
};
module.exports = nextConfig;
