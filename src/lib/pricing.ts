/**
 * Local prices. Each currency has its own round price, set to feel fair where
 * people live rather than converted from US dollars to the cent. Prices
 * include any VAT or GST, so the price shown is the price paid. Pure, so it's
 * safe on client and server; `visitorPricing` in ./visitor-pricing picks the
 * currency from the visitor's country.
 */

export type Currency = "usd" | "gbp" | "eur" | "cad" | "aud" | "nzd";
export type Product = "speech" | "keepsake";

/** Amounts in the smallest unit (cents or pence). Change prices here and nowhere else. */
export const PRICE_TABLE: Record<Currency, Record<Product, number>> = {
  usd: { speech: 3900, keepsake: 2900 },
  gbp: { speech: 2500, keepsake: 1900 },
  eur: { speech: 2900, keepsake: 2200 },
  cad: { speech: 4500, keepsake: 3500 },
  aud: { speech: 4500, keepsake: 3500 },
  nzd: { speech: 4900, keepsake: 3500 },
};

const SYMBOL: Record<Currency, string> = { usd: "US$", gbp: "£", eur: "€", cad: "CA$", aud: "A$", nzd: "NZ$" };

/** Countries that pay in euros. */
const EURO_COUNTRIES = new Set([
  "AT", "BE", "BG", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK",
  // Use the euro without being in the EU.
  "AD", "MC", "SM", "VA", "ME", "XK",
]);

export function currencyForCountry(country: string | null | undefined): Currency {
  const c = country?.trim().toUpperCase();
  if (!c) return "usd";
  if (c === "GB" || c === "IM" || c === "JE" || c === "GG") return "gbp";
  if (c === "CA") return "cad";
  if (c === "AU") return "aud";
  if (c === "NZ") return "nzd";
  if (EURO_COUNTRIES.has(c)) return "eur";
  return "usd";
}

export type Price = { currency: Currency; amount: number; label: string };

/** "£25", "CA$45"; US dollars read as plain "$39" in the US and "US$39" everywhere else. */
export function formatPrice(currency: Currency, amount: number, country?: string | null): string {
  const whole = amount % 100 === 0 ? String(amount / 100) : (amount / 100).toFixed(2);
  const symbol = currency === "usd" && country?.toUpperCase() === "US" ? "$" : SYMBOL[currency];
  return `${symbol}${whole}`;
}

export type Pricing = { country: string | null; currency: Currency; speech: Price; keepsake: Price };

export function pricingFor(country: string | null | undefined): Pricing {
  const currency = currencyForCountry(country);
  const price = (product: Product): Price => {
    const amount = PRICE_TABLE[currency][product];
    return { currency, amount, label: formatPrice(currency, amount, country) };
  };
  return { country: country?.toUpperCase() ?? null, currency, speech: price("speech"), keepsake: price("keepsake") };
}
