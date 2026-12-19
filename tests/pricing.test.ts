import { describe, expect, it } from "vitest";
import { currencyForCountry, formatPrice, pricingFor } from "@/lib/pricing";

describe("local pricing", () => {
  it("picks a currency from the visitor's country", () => {
    expect(currencyForCountry("GB")).toBe("gbp");
    expect(currencyForCountry("ca")).toBe("cad");
    expect(currencyForCountry("AU")).toBe("aud");
    expect(currencyForCountry("NZ")).toBe("nzd");
    expect(currencyForCountry("IE")).toBe("eur");
    expect(currencyForCountry("US")).toBe("usd");
    expect(currencyForCountry("JP")).toBe("usd");
    expect(currencyForCountry(null)).toBe("usd");
  });

  it("labels prices so the currency is never ambiguous", () => {
    expect(pricingFor("GB").speech.label).toBe("£25");
    expect(pricingFor("CA").speech.label).toBe("CA$45");
    expect(pricingFor("US").speech.label).toBe("$39");
    expect(pricingFor("JP").speech.label).toBe("US$39");
    expect(pricingFor(null).keepsake.label).toBe("US$29");
    expect(formatPrice("eur", 2950)).toBe("€29.50");
  });
});
