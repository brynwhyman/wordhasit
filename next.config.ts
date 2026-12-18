import type { NextConfig } from "next";

const PRIVATE = ["/p/:path*", "/projects/:path*", "/k/:path*", "/admin/:path*", "/api/:path*", "/auth/:path*", "/dev/:path*", "/signin"];

const nextConfig: NextConfig = {
  // Almost every page reads per-request data (projects, sessions), so we
  // render dynamically and opt out of Cache Components.
  cacheComponents: false,
  serverExternalPackages: ["@electric-sql/pglite", "@react-pdf/renderer"],
  outputFileTracingIncludes: {
    "/**": ["./src/assets/fonts/**", "./drizzle/**", "./content/**"],
  },
  poweredByHeader: false,
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      // The microphone is only for the contributor page.
      { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
    ];
    return [
      { source: "/:path*", headers: security },
      ...PRIVATE.map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] })),
    ];
  },
};

export default nextConfig;
