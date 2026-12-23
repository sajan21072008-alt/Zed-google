import { createFileRoute } from "@tanstack/react-router";

import { ListingRequestForm } from "@/components/listing-request-form";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About, contact & affiliate disclosure — Zed Store" },
      {
        name: "description",
        content:
          "What Zed Store is, how buying through Amazon, Flipkart and Meesho links works, our affiliate disclosure, and how to contact us.",
      },
      { property: "og:title", content: "About, contact & affiliate disclosure — Zed Store" },
      {
        property: "og:description",
        content: "How Zed Store works, our affiliate disclosure, and a form to get in touch.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div>
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 bg-brand-wash opacity-70" aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl px-4 py-12">
          <h1 className="text-4xl font-extrabold sm:text-5xl">About ZedBuy</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Only 4+ star picks across Amazon, Flipkart, and Meesho.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-12 px-4 py-12">
        <section aria-labelledby="why-zedbuy-heading">
          <h2 id="why-zedbuy-heading" className="text-2xl font-bold">
            Why you should buy from us
          </h2>
          <ol className="mt-6 space-y-6">
            <li className="glow-card p-5">
              <p className="font-display text-sm font-bold text-primary">01</p>
              <h3 className="mt-1 font-display text-lg font-bold">4+ star picks only</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Every product featured on ZedBuy is screened for proven ratings of 4 stars and
                above. We skip hype-driven listings and weak reviews so every recommendation earns
                its spot through real buyer satisfaction and dependable quality.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-sm font-bold text-primary">02</p>
              <h3 className="mt-1 font-display text-lg font-bold">We save your time</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Shopping online shouldn&apos;t mean digging through pages of mediocre 2- and 3-star
                products. We do the filtering up front, cutting out the clutter so you can go
                straight to dependable options and check out faster with confidence.
              </p>
            </li>
            <li className="glow-card p-5">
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
            <li className="glow-card p-5">
              <p className="font-display text-sm font-bold text-primary">04</p>
              <h3 className="mt-1 font-display text-lg font-bold">Multiple niches, one place</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Whether you&apos;re upgrading electronics, grabbing everyday accessories, refreshing
                your wardrobe, or styling your home, we cover multiple niches under one roof. Every
                category is organized simply so discovering your next great buy takes seconds.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-sm font-bold text-primary">05</p>
              <h3 className="mt-1 font-display text-lg font-bold">Your choice matters</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Don&apos;t see the product or category you&apos;re looking for in our store? Just
                fill out the quick request form below with the details or product type you want.
                Based on your demand, we&apos;ll research and add the best top-rated picks in that
                category within 3–5 working days.
              </p>
            </li>
          </ol>
        </section>

        <section aria-labelledby="how-we-work-heading">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Our Process</p>
          <h2 id="how-we-work-heading" className="mt-1 text-2xl font-bold">
            How we work
          </h2>
          <ol className="mt-6 space-y-4">
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 01
              </p>
              <h3 className="mt-1 font-display text-lg font-bold">Pick the niche</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                We start with a focused niche—often guided by what shoppers search for and request
                most.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 02
              </p>
              <h3 className="mt-1 font-display text-lg font-bold">Research top contenders</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                We scan Amazon, Flipkart, and Meesho to shortlist products with strong features and
                real value.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 03
              </p>
              <h3 className="mt-1 font-display text-lg font-bold">Filter ratings &amp; reviews</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Only 4+ star picks advance. Low-rated items and products with poor reviews are cut
                immediately.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 04
              </p>
              <h3 className="mt-1 font-display text-lg font-bold">Verify across the web</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                We cross-check reviews and real buyer feedback across online sources to catch hype
                or flaws.
              </p>
            </li>
            <li className="glow-card p-5">
              <p className="font-display text-xs font-bold uppercase tracking-wider text-primary">
                Step 05
              </p>
              <h3 className="mt-1 font-display text-lg font-bold">Publish the winners</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Only the final standouts go live on ZedBuy with direct links to the official
                platform.
              </p>
            </li>
          </ol>
        </section>

        <section
          id="disclosure"
          className="scroll-mt-24 rounded-3xl border bg-card p-6 shadow-card sm:p-8"
        >
          <h2 className="text-2xl font-bold">Affiliate disclosure</h2>
          <div className="mt-4 space-y-3 text-muted-foreground">
            <p>
              Zedbuy uses affiliate links. When you click a "Buy on Amazon", "Buy on Flipkart" or
              "Buy on Meesho" button and make a purchase, we may earn a commission from that
              platform. This costs you nothing extra.
            </p>
            <p>As an Amazon Associate we earn from qualifying purchases.</p>
            <p>
              Your order, payment, delivery and returns are handled by the platform you buy from,
              under its own terms. Prices and availability can change, so the platform's page always
              shows the current price.
            </p>
          </div>
        </section>

        <section aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="text-2xl font-bold">
            Request a new product listing
          </h2>
          <p className="mt-2 text-muted-foreground">
            Want a specific product added to Zedbuy? Drop the details below and we'll review it.
          </p>
          <ListingRequestForm
            idPrefix="about-contact"
            messageLabel="Message or product link"
            messagePlaceholder="Share the product name, Amazon/Flipkart/Meesho link, or your message…"
            submitLabel="Send message"
            successTitle="Thanks, your message has been sent."
            resetLabel="Send another message"
          />
        </section>
      </div>
    </div>
  );
}
