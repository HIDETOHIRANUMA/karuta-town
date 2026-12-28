import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The backend URL and publishable key reach browser code only through this inlining.
  // Both are safe in a page: the key grants anon, and row level security does the rest.
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL ?? '',
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
    KT_FAKE_BACKEND: process.env.KT_FAKE_BACKEND ?? '',
  },
  poweredByHeader: false,
};

export default nextConfig;
