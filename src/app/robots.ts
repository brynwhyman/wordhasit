import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/projects", "/admin", "/api/", "/auth/", "/dev/", "/signin"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
