import { ExternalLink } from "lucide-react";

import { platformClass } from "@/components/platform-badge";
import { buyLabel, type Product } from "@/lib/catalog";
import { recordBuyClick } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export function BuyButton({
  product,
  size = "default",
  className,
}: {
  product: Pick<Product, "platform" | "affiliate_url" | "name">;
  size?: "default" | "lg";
  className?: string;
}) {
  return (
    <a
      href={product.affiliate_url}
      target="_blank"
      rel="sponsored nofollow noopener"
      aria-label={`${buyLabel(product.platform)}: ${product.name} (opens in a new tab)`}
      onClick={() => void recordBuyClick()}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 hover:brightness-110 active:scale-[0.98] focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring",
        size === "lg" ? "h-12 px-7 text-base" : "h-10 px-4 text-sm",
        platformClass(product.platform),
        className,
      )}
    >
      {buyLabel(product.platform)}
      <ExternalLink className="size-4" aria-hidden="true" />
    </a>
  );
}
