import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    serverActions: {
      bodySizeLimit: '60MB',
    },
  },
  reactCompiler: true,
}

export default nextConfig
