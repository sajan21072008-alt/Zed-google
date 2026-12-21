import { describe, expect, it } from "vitest";

import { buyLabel, discountPercent, formatPrice, productInputSchema } from "@/lib/catalog";

const valid = {
  name: "Wireless Headphones",
  description: "",
  price: 2499,
  original_price: null,
  category: "electronics",
  platform: "amazon",
  affiliate_url: "https://www.amazon.in/dp/EXAMPLE?tag=zed-21",
  images: ["https://example.com/a.jpg"],
  is_featured: false,
  is_trending: false,
};

describe("buy button", () => {
  it("names the platform the purchase happens on", () => {
    expect(buyLabel("amazon")).toBe("Buy on Amazon");
    expect(buyLabel("flipkart")).toBe("Buy on Flipkart");
    expect(buyLabel("meesho")).toBe("Buy on Meesho");
  });
});

describe("prices", () => {
  it("shows rupees without paise", () => {
    expect(formatPrice(1299)).toBe("₹1,299");
  });

  it("shows a discount only when the original price is higher", () => {
    expect(discountPercent(2499, 4999)).toBe(50);
    expect(discountPercent(999, 999)).toBeNull();
    expect(discountPercent(999, null)).toBeNull();
  });
});

describe("adding a product", () => {
  it("accepts a name, image, price and affiliate link", () => {
    expect(productInputSchema.safeParse(valid).success).toBe(true);
  });

  it("needs a real affiliate link", () => {
    expect(productInputSchema.safeParse({ ...valid, affiliate_url: "amazon.in/dp/x" }).success).toBe(false);
  });

  it("only allows Amazon, Flipkart or Meesho", () => {
    expect(productInputSchema.safeParse({ ...valid, platform: "myntra" }).success).toBe(false);
  });

  it("needs at least one image", () => {
    expect(productInputSchema.safeParse({ ...valid, images: [] }).success).toBe(false);
  });
});
