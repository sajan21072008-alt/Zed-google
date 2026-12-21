import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addDoc, collection, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { Link2, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORIES,
  categoryLabel,
  PLATFORMS,
  productInputSchema,
  safeImageUrl,
  type Product,
  type ProductInput,
} from "@/lib/catalog";
import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";
import { categoriesQuery } from "@/lib/products.queries";

interface FormValues {
  name: string;
  description: string;
  niche: string;
  brand: string;
  price: string;
  original_price: string;
  category: string;
  platform: string;
  affiliate_url: string;
  images: string[];
  is_featured: boolean;
  is_trending: boolean;
}

const EMPTY: FormValues = {
  name: "",
  description: "",
  niche: "",
  brand: "",
  price: "",
  original_price: "",
  category: "",
  platform: "",
  affiliate_url: "",
  images: [],
  is_featured: false,
  is_trending: false,
};

function toValues(product: Product | null): FormValues {
  if (!product) return EMPTY;
  return {
    name: product.name,
    description: product.description,
    niche: product.niche,
    brand: product.brand,
    price: String(product.price),
    original_price: product.original_price === null ? "" : String(product.original_price),
    category: product.category,
    platform: product.platform,
    affiliate_url: product.affiliate_url,
    images: product.images,
    is_featured: product.is_featured,
    is_trending: product.is_trending,
  };
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}) {
  const queryClient = useQueryClient();
  const { data: fetchedCategories } = useQuery(categoriesQuery);
  const categories = fetchedCategories ?? CATEGORIES;
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [imageUrl, setImageUrl] = useState("");
  const categoryOptions =
    values.category && !categories.some((c) => c.value === values.category)
      ? [
          ...categories,
          { value: values.category, label: categoryLabel(values.category, categories) },
        ]
      : categories;

  useEffect(() => {
    if (open) {
      setValues(toValues(product));
      setErrors({});
      setImageUrl("");
    }
  }, [open, product]);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  const save = useMutation({
    mutationFn: async (input: ProductInput) => {
      if (product) {
        const path = `products/${product.id}`;
        try {
          await updateDoc(doc(db, "products", product.id), {
            ...input,
            updated_at: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        try {
          await addDoc(collection(db, "products"), {
            ...input,
            created_at: serverTimestamp(),
            updated_at: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, "products");
        }
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success(product ? "Product updated" : "Product added to the store");
      onOpenChange(false);
    },
    onError: () => toast.error("The product wasn't saved. Please try again."),
  });

  function addImageUrl() {
    const safeUrl = safeImageUrl(imageUrl);
    if (!safeUrl) {
      setErrors((e) => ({ ...e, images: "Image links must start with https:// or /images/" }));
      return;
    }
    if (values.images.includes(safeUrl)) {
      setErrors((e) => ({ ...e, images: "This image link is already added" }));
      return;
    }
    if (values.images.length >= 8) {
      setErrors((e) => ({ ...e, images: "Up to 8 images per product" }));
      return;
    }
    setValues((v) => ({ ...v, images: [...v.images, safeUrl] }));
    setImageUrl("");
    setErrors((e) => {
      const { images: _removed, ...rest } = e;
      return rest;
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (save.isPending) return;
    const parsed = productInputSchema.safeParse({
      ...values,
      price: values.price.trim() === "" ? Number.NaN : Number(values.price),
      original_price: values.original_price.trim() === "" ? null : Number(values.original_price),
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !next[key]) next[key] = key === "price" ? "Enter a price" : issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    save.mutate(parsed.data);
  }

  const fieldError = (key: string) =>
    errors[key] ? <p className="text-sm text-destructive">{errors[key]}</p> : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{product ? "Edit product" : "Add a product"}</DialogTitle>
          <DialogDescription>It shows on the store as soon as you save.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Step 1: Company */}
          <section aria-labelledby="step-company" className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-on-brand">
                1
              </span>
              <h3 id="step-company" className="text-sm font-bold">
                Select company
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Company">
              {PLATFORMS.map((p) => {
                const active = values.platform === p.value;
                return (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      set("platform", p.value);
                      if (errors["platform"]) {
                        setErrors((prev) => {
                          const { platform: _removed, ...rest } = prev;
                          return rest;
                        });
                      }
                    }}
                    className={`rounded-2xl border px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring ${
                      active
                        ? "border-transparent bg-brand-gradient text-on-brand shadow-glow"
                        : "bg-card text-foreground hover:border-primary/40"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            {fieldError("platform")}
          </section>

          {/* Step 2: Category & Niche */}
          <section aria-labelledby="step-niche" className="space-y-3 border-t pt-5">
            <div className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-on-brand">
                2
              </span>
              <h3 id="step-niche" className="text-sm font-bold">
                Category & niche
              </h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-category">Category</Label>
                <Select value={values.category} onValueChange={(v) => set("category", v)}>
                  <SelectTrigger id="p-category">
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldError("category")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-niche">Niche / Sub-category</Label>
                <Input
                  id="p-niche"
                  placeholder="Wireless Audio, Casual Kurtas"
                  value={values.niche}
                  maxLength={80}
                  onChange={(e) => set("niche", e.target.value)}
                />
                {fieldError("niche")}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-brand">Brand (optional)</Label>
              <Input
                id="p-brand"
                placeholder="boAt, Samsung, Nike"
                value={values.brand}
                maxLength={60}
                onChange={(e) => set("brand", e.target.value)}
              />
              {fieldError("brand")}
            </div>
          </section>

          {/* Step 3: Name, Price, Images, Description & Upload */}
          <section aria-labelledby="step-details" className="space-y-4 border-t pt-5">
            <div className="flex items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-on-brand">
                3
              </span>
              <h3 id="step-details" className="text-sm font-bold">
                Product details & upload
              </h3>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-name">Product name</Label>
              <Input
                id="p-name"
                value={values.name}
                maxLength={200}
                onChange={(e) => set("name", e.target.value)}
              />
              {fieldError("name")}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-price">Price (₹)</Label>
                <Input
                  id="p-price"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={values.price}
                  onChange={(e) => set("price", e.target.value)}
                />
                {fieldError("price")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-original">Original price (₹, optional)</Label>
                <Input
                  id="p-original"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={values.original_price}
                  onChange={(e) => set("original_price", e.target.value)}
                />
                {fieldError("original_price")}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-image-url">Images</Label>
              {values.images.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {values.images.map((src, i) => (
                    <li
                      key={`${src}-${i}`}
                      className="relative size-20 overflow-hidden rounded-2xl border bg-muted"
                    >
                      <img
                        src={src}
                        alt={`Product image ${i + 1}`}
                        className="size-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Remove image ${i + 1}`}
                        onClick={() =>
                          set(
                            "images",
                            values.images.filter((_, idx) => idx !== i),
                          )
                        }
                        className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-background/90 shadow-sm hover:bg-background"
                      >
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="flex gap-2">
                <Input
                  id="p-image-url"
                  value={imageUrl}
                  placeholder="Paste an https:// image link"
                  aria-label="Image link"
                  onChange={(e) => setImageUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addImageUrl();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  aria-label="Add image link"
                  onClick={addImageUrl}
                >
                  <Link2 />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Add 1 to 8 direct https:// image links (or /images/ demo photos). The first image is
                shown on product cards.
              </p>
              {fieldError("images")}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-description">Description (optional)</Label>
              <Textarea
                id="p-description"
                rows={3}
                value={values.description}
                maxLength={2000}
                onChange={(e) => set("description", e.target.value)}
              />
              {fieldError("description")}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-link">Affiliate link</Label>
              <Input
                id="p-link"
                type="url"
                inputMode="url"
                placeholder="https://"
                value={values.affiliate_url}
                maxLength={2000}
                onChange={(e) => set("affiliate_url", e.target.value)}
              />
              {fieldError("affiliate_url")}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium">
                Show in Featured
                <Switch
                  checked={values.is_featured}
                  onCheckedChange={(v) => set("is_featured", v)}
                />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium">
                Trending (travelling strip)
                <Switch
                  checked={values.is_trending}
                  onCheckedChange={(v) => set("is_trending", v)}
                />
              </label>
            </div>
          </section>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              className="rounded-full"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={save.isPending}
              className="rounded-full bg-brand-gradient text-on-brand shadow-glow hover:brightness-110"
            >
              {save.isPending ? "Uploading…" : product ? "Save changes" : "Upload product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
