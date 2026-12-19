import "server-only";
import { headers } from "next/headers";
import { pricingFor, type Pricing } from "./pricing";

/**
 * Prices for whoever is making this request. Vercel sets x-vercel-ip-country
 * at its edge; anywhere else (local development) there's no country, so
 * prices fall back to US dollars.
 */
export async function visitorPricing(): Promise<Pricing> {
  const h = await headers();
  return pricingFor(h.get("x-vercel-ip-country"));
}
