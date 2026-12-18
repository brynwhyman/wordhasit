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
    const dev = process.env.NODE_ENV !== "production";
    // Next.js inlines small bootstrap scripts, so scripts need 'unsafe-inline' without a nonce setup.
    // Everything else is locked to our own origin; Stripe is a redirect, not an embed.
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      `connect-src 'self'${dev ? " ws:" : ""}`,
      "media-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://checkout.stripe.com",
      "frame-ancestors 'none'",
      ...(dev ? [] : ["upgrade-insecure-requests"]),
    ].join("; ");
    const security = [
      { key: "Content-Security-Policy", value: csp },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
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
