import type { NextConfig } from 'next';

const backendUrl = process.env.AMPLIFY_BACKEND_URL ?? '';

/** The routes that voice a card. Only they carry the voice, its dictionaries and its runtime. */
const VOICING = ['/api/voice', '/api/listen/voice', '/api/demo/voice'];
const RUNTIME = './node_modules/onnxruntime-node/bin/napi-v6';
const forVoicing = (files: string[]) => Object.fromEntries(VOICING.map((route) => [route, files]));

/** A page may load its own files and talk to the deck's database, and nothing else. */
const CONTENT_POLICY = [
  "default-src 'self'",
  `connect-src 'self' ${backendUrl}`.trim(),
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  // Next.js starts a static page from inline scripts; its dev server also evaluates code.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  // The backend URL and publishable key reach browser code only through this inlining.
  // Both are safe in a page: the key grants anon, and row level security does the rest.
  env: {
    AMPLIFY_BACKEND_URL: backendUrl,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
    KT_FAKE_BACKEND: process.env.KT_FAKE_BACKEND ?? '',
  },
  // Both load a file that sits beside them (a shared library, a WebAssembly dictionary).
  serverExternalPackages: ['onnxruntime-node', 'lindera-wasm-ipadic-nodejs'],
  // The tracer can't see files opened by name, nor the library the addon links to. Amplify
  // builds and runs on arm64 Linux; the runtimes for other machines stay behind.
  outputFileTracingIncludes: forVoicing(['./voice-model/**', `${RUNTIME}/linux/${process.arch}/**`, './node_modules/lindera-wasm-ipadic-nodejs/**']),
  outputFileTracingExcludes: {
    ...forVoicing([`${RUNTIME}/{darwin,win32}/**`, `${RUNTIME}/linux/${process.arch === 'arm64' ? 'x64' : 'arm64'}/**`]),
    // Amplify takes 250 MB of server files at most, and the voice is most of ours. No page uses
    // next/image, so the image library that Next.js puts beside its server (37 MB) stays behind too.
    'next-server': ['./node_modules/@img/**', './node_modules/sharp/**'],
  },
  // Without the second setting, a request to /_next/image makes Next.js create a folder for its
  // pictures. The files are read-only on Amplify, and the failure ends the whole server.
  images: { unoptimized: true, maximumDiskCacheSize: 0 },
  poweredByHeader: false,
  // One static 404 for every address that isn't there (the app has more than one root layout).
  experimental: { globalNotFound: true },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: CONTENT_POLICY },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
  ],
};

export default nextConfig;
