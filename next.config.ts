import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    proxyClientMaxBodySize: '256MB',
    serverActions: {
      bodySizeLimit: '256MB',
    },
  },
  reactCompiler: true,
}

export default nextConfig
