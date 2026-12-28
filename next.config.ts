import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  serverExternalPackages: ["@libsql/client"],
  // WebP only, in few sizes: AVIF takes three times as long to encode, and on a single server that
  // work holds up every other file until the cache is warm. Results are kept for 31 days.
  images: { formats: ["image/webp"], qualities: [75, 85], deviceSizes: [640, 828, 1200, 1920], imageSizes: [96, 256, 384], minimumCacheTTL: 2678400 },
  // Precaution: Turbopack 16.5.3 crashed once on a stale entry in its saved development cache. Starting fresh costs about a second.
  experimental: { turbopackFileSystemCacheForDev: false },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
      { source: "/(media|models)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
    ];
  },
};

export default nextConfig;
