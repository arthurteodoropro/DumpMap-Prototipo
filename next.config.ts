import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function nextConfig(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      experimental: {
        serverActions: {
          // Codespaces can forward its public host while the browser uses localhost.
          allowedOrigins: ['localhost:3000'],
        },
      },
    };
  }

  return {};
}
