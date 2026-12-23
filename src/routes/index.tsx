import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import { DealMarquee } from "@/components/deal-marquee";
import { ListingRequestForm } from "@/components/listing-request-form";
import { ProductGrid } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  categoryLabel,
  isCategory,
  isPlatform,
  isPriceRange,
  PLATFORMS,
  PRICE_RANGES,
  type CategoryItem,
  type Product,
} from "@/lib/catalog";
import {
  categoriesQuery,
  demoSeedQuery,
  filterShowcaseProducts,
  productListQuery,
  recentProductsQuery,
  showcaseSettingsQuery,
} from "@/lib/products.queries";
import { cn } from "@/lib/utils";

export interface ShopSearch {
  q?: string;
  category?: string;
  platform?: string;
  price?: string;
}

type ShopPatch = { [K in keyof ShopSearch]?: ShopSearch[K] | undefined };

export function cleanSearch(input: ShopPatch): ShopSearch {
  const out: ShopSearch = {};
  const q = input.q?.trim().slice(0, 100);
  if (q) out.q = q;
  if (isCategory(input.category)) out.category = input.category;
  if (isPlatform(input.platform)) out.platform = input.platform;
  if (isPriceRange(input.price)) out.price = input.price;
  return out;
}

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): ShopSearch => {
    const q = s["q"];
    const category = s["category"];
    const platform = s["platform"];
    const price = s["price"];
    return cleanSearch({
      q: typeof q === "string" ? q : undefined,
      category: typeof category === "string" ? category : undefined,
      platform: typeof platform === "string" ? platform : undefined,
      price: typeof price === "string" ? price : undefined,
    });
  },
  loaderDeps: ({ search }) => ({
    q: search.q,
    category: search.category,
    platform: search.platform,
    price: search.price,
  }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productListQuery(cleanSearch(deps))),
      context.queryClient.ensureQueryData(recentProductsQuery),
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(showcaseSettingsQuery),
      context.queryClient.ensureQueryData(demoSeedQuery),
    ]),
  head: () => ({
    meta: [
      { title: "Zed Store — Deals from Amazon, Flipkart & Meesho" },
      {
        name: "description",
        content:
          "Search and filter every Zed Store product by category, niche and platform: Amazon, Flipkart or Meesho.",
      },
      { property: "og:title", content: "Zed Store — Deals from Amazon, Flipkart & Meesho" },
      {
        property: "og:description",
        content: "Electronics, accessories, mobile, fashion and more from Amazon, Flipkart and Meesho.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
  errorComponent: ShopError,
  notFoundComponent: () => (
    <p className="p-10 text-center text-muted-foreground">Page not found.</p>
  ),
});

function ShopError({ error }: ErrorComponentProps) {
  console.error(error);
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">We couldn't load the products</h1>
      <p className="mt-2 text-muted-foreground">Please refresh the page to try again.</p>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition duration-200 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
        active
          ? "border-transparent bg-brand-gradient text-on-brand shadow-glow"
          : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function groupProductsByCategory(
  products: Product[],
  categories: readonly CategoryItem[],
): Array<{ value: string; label: string; items: Product[] }> {
  const buckets = new Map<string, Product[]>();
  for (const product of products) {
    const existing = buckets.get(product.category);
    if (existing) {
      existing.push(product);
    } else {
      buckets.set(product.category, [product]);
    }
  }

  const ordered: Array<{ value: string; label: string; items: Product[] }> = [];
  for (const cat of categories) {
    const items = buckets.get(cat.value);
    if (items && items.length > 0) {
      ordered.push({ value: cat.value, label: cat.label, items });
      buckets.delete(cat.value);
    }
  }

  for (const [value, items] of buckets.entries()) {
    ordered.push({ value, label: categoryLabel(value, categories), items });
  }

  return ordered;
}

function ShopPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(productListQuery(search));
  const { data: recent } = useSuspenseQuery(recentProductsQuery);
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: showcaseSettings } = useSuspenseQuery(showcaseSettingsQuery);
  const { data: demoSeeded } = useSuspenseQuery(demoSeedQuery);
  const showcaseProducts = filterShowcaseProducts(recent, showcaseSettings);
  const [text, setText] = useState(search.q ?? "");

  function update(patch: ShopPatch) {
    void navigate({
      to: ".",
      search: (prev) => cleanSearch({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });
  }

  // Sync input when URL search changes externally (e.g., clicking Logo or Clear filters).
  useEffect(() => {
    setText(search.q ?? "");
  }, [search.q]);

  // Typing updates the filter after a short pause, so each keystroke does not reload the list.
  useEffect(() => {
    if (text.trim() === (search.q ?? "")) return;
    const timer = window.setTimeout(() => update({ q: text }), 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const hasFilters = Boolean(search.q || search.category || search.platform || search.price);
  const shown = data.items.length;
  const categoryGroups = groupProductsByCategory(data.items, categories);

  return (
    <div>
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 bg-brand-wash opacity-70" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 pt-6 sm:pt-8">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
              Welcome to <span className="text-brand-gradient">Zed Buy</span>
            </h1>
            <p className="mx-auto mt-2.5 max-w-2xl text-base font-medium text-muted-foreground sm:text-lg">
              Best pick from Amazon, Flipkart and Meesho across multiple niches
            </p>
          </div>
        </div>
        <div className="relative mt-5 w-full overflow-hidden bg-black sm:mt-6">
          <div className="aspect-video w-full">
            <video
              className="pointer-events-none block h-full w-full select-none object-cover"
              autoPlay
              muted
              loop
              playsInline
              disablePictureInPicture
              preload="auto"
              poster="/assets/zed-buy-intro-poster.jpg"
              aria-label="Zed Buy brand intro video"
            >
              <source src="/assets/zed-buy-intro.mp4" type="video/mp4" />
              <source
                src="/assets/aistudio/Untitled_2026-12-22_20.13.00_77e1a6c7.mp4"
                type='video/mp4; codecs="hvc1"'
              />
            </video>
          </div>
        </div>
        <div className="relative mx-auto max-w-6xl px-4">
          <div className="search-travel-border mx-auto mt-6 max-w-xl sm:mt-7">
            <div className="relative z-10 rounded-full bg-background">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 z-20 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Search products or niche"
                aria-label="Search products or niche"
                maxLength={100}
                className="h-11 rounded-full border-0 bg-background pl-11 pr-4 text-base shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
              />
            </div>
          </div>
        </div>
        <div className="relative pb-6 sm:pb-8">
          <DealMarquee products={showcaseProducts} showDemoFallback={!demoSeeded} />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="space-y-3">
          <div
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Category"
          >
            <Chip active={!search.category} onClick={() => update({ category: undefined })}>
              All categories
            </Chip>
            {categories.map((c) => (
              <Chip
                key={c.value}
                active={search.category === c.value}
                onClick={() => update({ category: c.value })}
              >
                {c.label}
              </Chip>
            ))}
          </div>
          <div
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Platform"
          >
            <Chip active={!search.platform} onClick={() => update({ platform: undefined })}>
              All platforms
            </Chip>
            {PLATFORMS.map((p) => (
              <Chip
                key={p.value}
                active={search.platform === p.value}
                onClick={() => update({ platform: p.value })}
              >
                {p.label}
              </Chip>
            ))}
          </div>
          <div
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Price"
          >
            <Chip active={!search.price} onClick={() => update({ price: undefined })}>
              All prices
            </Chip>
            {PRICE_RANGES.map((r) => (
              <Chip
                key={r.value}
                active={search.price === r.value}
                onClick={() => update({ price: r.value })}
              >
                {r.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mb-5 mt-6 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {data.total} {data.total === 1 ? "product" : "products"}
          </p>
          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => {
                setText("");
                void navigate({ to: ".", search: {}, replace: true, resetScroll: false });
              }}
            >
              <X /> Clear filters
            </Button>
          ) : null}
        </div>

        {shown > 0 ? (
          <div className="space-y-12">
            {categoryGroups.map((group, groupIndex) => (
              <section
                key={group.value}
                aria-labelledby={`cat-heading-${group.value}`}
                className="space-y-4"
              >
                <div className="flex items-baseline justify-between gap-3 border-b pb-2.5">
                  <h2
                    id={`cat-heading-${group.value}`}
                    className="font-display text-xl font-extrabold tracking-tight sm:text-2xl"
                  >
                    {group.label}
                  </h2>
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">
                    {group.items.length} {group.items.length === 1 ? "item" : "items"}
                  </span>
                </div>
                <ProductGrid
                  products={group.items}
                  priorityCount={groupIndex === 0 ? 4 : 0}
                  categories={categories}
                />
              </section>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed p-12 text-center">
            <p className="font-semibold">No products match</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search or clear the filters.
            </p>
          </div>
        )}
      </div>

      <section
        id="about-zedbuy"
        aria-labelledby="about-zedbuy-heading"
        className="mt-6 border-t bg-card/40"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              About ZedBuy
            </p>
            <h2
              id="about-zedbuy-heading"
              className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl"
            >
              Why you should buy from us
            </h2>
          </div>

          <ol className="mt-8 grid gap-5 border-t pt-8 sm:grid-cols-2">
            <li className="glow-card p-6">
              <p className="font-display text-sm font-bold text-primary">01</p>
              <h3 className="mt-1 font-display text-lg font-bold">4+ star picks only</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Every product featured on ZedBuy is screened for proven ratings of 4 stars and
                above. We skip hype-driven listings and weak reviews so every recommendation earns
                its spot through real buyer satisfaction and dependable quality.
              </p>
            </li>
            <li className="glow-card p-6">
              <p className="font-display text-sm font-bold text-primary">02</p>
              <h3 className="mt-1 font-display text-lg font-bold">We save your time</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Shopping online shouldn&apos;t mean digging through pages of mediocre 2- and 3-star
                products. We do the filtering up front, cutting out the clutter so you can go
                straight to dependable options and check out faster with confidence.
              </p>
            </li>
            <li className="glow-card p-6">
              <p className="font-display text-sm font-bold text-primary">03</p>
              <h3 className="mt-1 font-display text-lg font-bold">
                Best picks across top platforms
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Instead of bouncing between separate apps and tabs, ZedBuy brings top-rated finds
                from Amazon, Flipkart, and Meesho into one clean storefront. Compare standout
                products side by side and complete your order directly on the official platform you
                already trust.
              </p>
            </li>
            <li className="glow-card p-6">
              <p className="font-display text-sm font-bold text-primary">04</p>
              <h3 className="mt-1 font-display text-lg font-bold">Multiple niches, one place</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Whether you&apos;re upgrading electronics, grabbing everyday accessories, refreshing
                your wardrobe, or styling your home, we cover multiple niches under one roof. Every
                category is organized simply so discovering your next great buy takes seconds.
              </p>
            </li>
            <li className="glow-card p-6 sm:col-span-2">
              <p className="font-display text-sm font-bold text-primary">05</p>
              <h3 className="mt-1 font-display text-lg font-bold">Your choice matters</h3>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Don&apos;t see the product or category you&apos;re looking for in our store? Just
                fill out the quick request form below with the details or product type you want.
                Based on your demand, we&apos;ll research and add the best top-rated picks in that
                category within 3–5 working days.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section
        id="how-we-work"
        aria-labelledby="how-we-work-heading"
        className="border-t"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">Our Process</p>
            <h2
              id="how-we-work-heading"
              className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl"
            >
              How we work
            </h2>
          </div>

          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 01
              </p>
              <h3 className="mt-2 font-display text-base font-bold">Pick the niche</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                We start with a focused niche—often guided by what shoppers search for and request
                most.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 02
              </p>
              <h3 className="mt-2 font-display text-base font-bold">Research top contenders</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                We scan Amazon, Flipkart, and Meesho to shortlist products with strong features and
                real value.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 03
              </p>
              <h3 className="mt-2 font-display text-base font-bold">Filter ratings &amp; reviews</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Only 4+ star picks advance. Low-rated items and products with poor reviews are cut
                immediately.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 04
              </p>
              <h3 className="mt-2 font-display text-base font-bold">Verify across the web</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                We cross-check reviews and real buyer feedback across online sources to catch hype
                or flaws.
              </p>
            </li>
            <li className="glow-card p-5 sm:col-span-2 lg:col-span-1">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 05
              </p>
              <h3 className="mt-2 font-display text-base font-bold">Publish the winners</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Only the final standouts go live on ZedBuy with direct links to the official
                platform.
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section
        id="request-listing"
        aria-labelledby="request-listing-heading"
        className="border-t"
      >
        <div className="mx-auto max-w-3xl px-4 py-14 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            New product listing
          </p>
          <h2
            id="request-listing-heading"
            className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl"
          >
            Want a product added to Zedbuy?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Send us the product name or link from Amazon, Flipkart or Meesho. If it passes our pick
            bar, we'll list it here.
          </p>
          <ListingRequestForm idPrefix="shop-listing" />
        </div>
      </section>
    </div>
  );
}
