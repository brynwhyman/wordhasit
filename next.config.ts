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
    // Everything else is locked to our own origin, apart from Stripe's payment form.
    const csp = [
      "default-src 'self'",
      // Stripe.js and its embedded payment form (Stripe's published CSP list, plus Link).
      `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://js.stripe.com https://*.js.stripe.com https://maps.googleapis.com`,
      "frame-src https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://link.com https://*.link.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.stripe.com https://*.link.com",
      "font-src 'self'",
      `connect-src 'self'${dev ? " ws:" : ""} https://api.stripe.com https://maps.googleapis.com https://link.com https://*.link.com`,
      "media-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://checkout.stripe.com",
      "frame-ancestors 'none'",
      ...(dev ? [] : ["upgrade-insecure-requests"]),
    ].join("; ");
    const security = [
      { key: "Content-Security-Policy", value: csp },
      // Allow popups so wallet and Link sign-in windows from the payment form keep working.
      { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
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
