/* You may copy this code to your .ab file definition directly */

import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Turbopack configuration to fix workspace root warning
  turbopack: {
    root: __dirname,
  },

  // Output file tracing root to fix lockfile detection
  outputFileTracingRoot: __dirname,

  // Other Next.js config options
  experimental: {
    // Add experimental features here if needed
  },
};

export default nextConfig;
