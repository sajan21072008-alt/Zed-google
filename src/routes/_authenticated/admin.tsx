import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { OverviewPanel } from "@/components/admin/overview-panel";
import { ProductFormDialog } from "@/components/admin/product-form-dialog";
import { PlatformBadge } from "@/components/platform-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CATEGORIES,
  categoryInputSchema,
  categoryLabel,
  formatPrice,
  PLATFORMS,
  safeImageUrl,
  showcaseSettingsSchema,
  slugifyCategory,
  type CategoryItem,
  type ContactMessage,
  type Product,
} from "@/lib/catalog";
import { DEMO_PRODUCTS } from "@/lib/demo-products";
import { db, isBootstrappedAdminEmail } from "@/lib/firebase";
import { deleteFirestoreImagesByUrls } from "@/lib/firestore-images";
import { handleFirestoreError, OperationType } from "@/lib/firestore-reporting";
import {
  categoriesQuery,
  demoSeedQuery,
  filterShowcaseProducts,
  PAGE_SIZE,
  productListQuery,
  recentProductsQuery,
  showcaseSettingsQuery,
  toIsoString,
} from "@/lib/products.queries";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Store admin — Zed Store" },
      { name: "description", content: "Add and manage the products shown on Zed Store." },
      { property: "og:title", content: "Store admin — Zed Store" },
      { property: "og:description", content: "Add and manage the products shown on Zed Store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const tabTriggerClass =
  "relative shrink-0 rounded-none border-b-2 border-transparent bg-transparent px-0 pb-3 pt-1 text-sm font-medium text-muted-foreground shadow-none transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none";

function formatMessageDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()) || date.getTime() === 0) return "Date unavailable";
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function AdminPage() {
  const { userId, userEmail, emailVerified } = Route.useRouteContext();

  const role = useQuery({
    queryKey: ["is-admin", userId, userEmail, emailVerified],
    queryFn: async () => {
      if (isBootstrappedAdminEmail(userEmail, emailVerified)) {
        return true;
      }
      if (!emailVerified) return false;
      const adminPath = `admins/${userId}`;
      try {
        const snap = await getDoc(doc(db, "admins", userId));
        return snap.exists();
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, adminPath);
      }
    },
  });

  if (role.isPending) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-24 text-center text-sm text-muted-foreground">
        Checking access…
      </div>
    );
  }

  if (role.isError) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <p className="font-medium text-foreground">We couldn't check your access</p>
        <p className="mt-1.5 text-sm text-muted-foreground">Please refresh the page to try again.</p>
      </div>
    );
  }

  if (!role.data) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Zed Store
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
            Admin dashboard
          </h1>
          <p className="mt-1.5 truncate text-sm text-muted-foreground">{userEmail}</p>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0 rounded-full">
          <Link to="/">
            View store <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </header>

      <Tabs defaultValue="overview" className="mt-10">
        <div className="overflow-x-auto border-b [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabsList className="h-auto w-max min-w-full justify-start gap-6 rounded-none bg-transparent p-0 sm:gap-8">
            <TabsTrigger value="overview" className={tabTriggerClass}>
              Overview
            </TabsTrigger>
            <TabsTrigger value="products" className={tabTriggerClass}>
              Products
            </TabsTrigger>
            <TabsTrigger value="categories" className={tabTriggerClass}>
              Categories
            </TabsTrigger>
            <TabsTrigger value="showcase" className={tabTriggerClass}>
              Travelling Strip
            </TabsTrigger>
            <TabsTrigger value="messages" className={tabTriggerClass}>
              Messages
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="animate-page-in mt-8 focus-visible:outline-hidden">
          <OverviewPanel />
        </TabsContent>
        <TabsContent value="products" className="animate-page-in mt-8 focus-visible:outline-hidden">
          <ProductsPanel />
        </TabsContent>
        <TabsContent value="categories" className="animate-page-in mt-8 focus-visible:outline-hidden">
          <CategoriesPanel />
        </TabsContent>
        <TabsContent value="showcase" className="animate-page-in mt-8 focus-visible:outline-hidden">
          <ShowcasePanel />
        </TabsContent>
        <TabsContent value="messages" className="animate-page-in mt-8 focus-visible:outline-hidden">
          <MessagesPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ProductsPanel() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const list = useQuery({ ...productListQuery({ page }), placeholderData: keepPreviousData });
  const { data: categories } = useQuery(categoriesQuery);
  const demoSeed = useQuery(demoSeedQuery);
  const autoSeededRef = useRef(false);

  const seedDemo = useMutation({
    mutationFn: async () => {
      try {
        const batch = writeBatch(db);
        for (const item of DEMO_PRODUCTS) {
          batch.set(doc(collection(db, "products")), {
            ...item,
            created_at: serverTimestamp(),
            updated_at: serverTimestamp(),
          });
        }
        batch.set(doc(db, "settings", "demo_seed"), {
          seeded: true,
          updated_at: serverTimestamp(),
        });
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, "products");
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["settings", "demo_seed"] }),
      ]);
      toast.success("Demo products added — edit or delete any of them anytime");
    },
    onError: () => toast.error("Could not add demo products. Please try again."),
  });

  const remove = useMutation({
    mutationFn: async (product: Product): Promise<{ failedImages: number }> => {
      const path = `products/${product.id}`;
      try {
        await deleteDoc(doc(db, "products", product.id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
      try {
        const failedImages = await deleteFirestoreImagesByUrls(product.images);
        return { failedImages };
      } catch {
        return { failedImages: product.images.length };
      }
    },
    onSuccess: async ({ failedImages }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["storage-usage"] }),
      ]);
      if (failedImages > 0) {
        toast.warning("Product removed, though some stored images could not be cleaned up.");
      } else {
        toast.success("Product removed");
      }
    },
    onError: () => toast.error("The product wasn't removed. Please try again."),
  });

  const items = list.data?.items ?? [];
  const total = list.data?.total ?? 0;

  // Seed starter demo products once on a brand-new empty store so they are real, editable, and deletable.
  useEffect(() => {
    if (autoSeededRef.current) return;
    if (!list.isSuccess || !demoSeed.isSuccess) return;
    if (total === 0 && !demoSeed.data && !seedDemo.isPending) {
      autoSeededRef.current = true;
      seedDemo.mutate();
    }
  }, [list.isSuccess, demoSeed.isSuccess, demoSeed.data, total, seedDemo]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground tabular-nums">
          {total} {total === 1 ? "product" : "products"} in catalog
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          {total === 0 ? (
            <Button
              variant="outline"
              className="rounded-full"
              disabled={seedDemo.isPending}
              onClick={() => seedDemo.mutate()}
            >
              {seedDemo.isPending ? "Adding demos…" : "Add demo products"}
            </Button>
          ) : null}
          <Button
            className="rounded-full bg-brand-gradient text-on-brand hover:brightness-110"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus /> Add product
          </Button>
        </div>
      </div>

      {list.isPending ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Loading products…</p>
      ) : list.isError ? (
        <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
          <p className="text-sm font-medium text-foreground">We couldn't load the products</p>
          <p className="mt-1.5 text-sm text-muted-foreground">Refresh the page to try again.</p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
          <p className="font-medium">No products yet</p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Add your first product to show it on the store.
          </p>
        </div>
      ) : (
        <ul className="space-y-3.5">
          {items.map((p) => {
            const thumb = safeImageUrl(p.images[0]);
            return (
              <li
                key={p.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-foreground/15 sm:gap-5 sm:px-5 sm:py-4"
              >
                {thumb ? (
                  <img
                    src={thumb}
                    alt=""
                    loading="lazy"
                    className="size-16 shrink-0 rounded-xl bg-muted object-cover"
                  />
                ) : (
                  <div className="size-16 shrink-0 rounded-xl bg-muted" aria-hidden="true" />
                )}
                <div className="min-w-0 space-y-1.5">
                  <Link
                    to="/product/$productId"
                    params={{ productId: p.id }}
                    className="block truncate text-sm font-semibold hover:text-primary sm:text-base"
                  >
                    {p.name}
                  </Link>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                    <PlatformBadge platform={p.platform} className="px-2 py-0.5 text-[10px]" />
                    <span>{categoryLabel(p.category, categories)}</span>
                    {p.brand ? <span>· {p.brand}</span> : null}
                    {p.niche ? <span>· {p.niche}</span> : null}
                    <span className="font-semibold text-foreground tabular-nums">
                      {formatPrice(p.price)}
                    </span>
                    {p.is_featured ? (
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                        Featured
                      </span>
                    ) : null}
                    {p.is_trending ? (
                      <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
                        Trending
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-9 rounded-full"
                    aria-label={`Edit ${p.name}`}
                    onClick={() => {
                      setEditing(p);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-9 rounded-full text-destructive hover:text-destructive"
                    aria-label={`Delete ${p.name}`}
                    disabled={remove.isPending}
                    onClick={() => setDeleting(p)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {items.length < total && items.length >= page * PAGE_SIZE ? (
        <div className="pt-2 text-center">
          <Button variant="outline" className="rounded-full px-6" onClick={() => setPage((n) => n + 1)}>
            Show more
          </Button>
        </div>
      ) : null}

      <ProductFormDialog open={formOpen} onOpenChange={setFormOpen} product={editing} />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? undefined : setDeleting(null))}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this product?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleting?.name}" will disappear from the store straight away. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleting) remove.mutate(deleting);
                setDeleting(null);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function CategoriesPanel() {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<CategoryItem | null>(null);

  const categories = useQuery(categoriesQuery);
  const slugPreview = slugifyCategory(label);

  const create = useMutation({
    mutationFn: async (input: { label: string; value: string }) => {
      const path = `categories/${input.value}`;
      const ref = doc(db, "categories", input.value);
      let isUpdate = false;
      try {
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          isUpdate = true;
          await updateDoc(ref, {
            label: input.label,
            hidden: false,
            updated_at: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            value: input.value,
            label: input.label,
            hidden: false,
            created_at: serverTimestamp(),
            updated_at: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    onSuccess: async () => {
      setLabel("");
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Category saved");
    },
    onError: () => toast.error("The category wasn't added. Please try again."),
  });

  const rename = useMutation({
    mutationFn: async ({ category, newLabel }: { category: CategoryItem; newLabel: string }) => {
      const path = `categories/${category.value}`;
      try {
        if (category.isStored) {
          await updateDoc(doc(db, "categories", category.value), {
            label: newLabel,
            hidden: false,
            updated_at: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, "categories", category.value), {
            value: category.value,
            label: newLabel,
            hidden: false,
            created_at: serverTimestamp(),
            updated_at: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          category.isStored ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      }
    },
    onSuccess: async () => {
      setEditing(null);
      setEditLabel("");
      setEditError(null);
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Category updated");
    },
    onError: () => toast.error("The category wasn't updated. Please try again."),
  });

  const remove = useMutation({
    mutationFn: async (category: CategoryItem) => {
      const path = `categories/${category.value}`;
      try {
        if (!category.isCustom) {
          if (category.isStored) {
            await updateDoc(doc(db, "categories", category.value), {
              label: category.label,
              hidden: true,
              updated_at: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, "categories", category.value), {
              value: category.value,
              label: category.label,
              hidden: true,
              created_at: serverTimestamp(),
              updated_at: serverTimestamp(),
            });
          }
        } else {
          await deleteDoc(doc(db, "categories", category.value));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success("Category deleted");
    },
    onError: () => toast.error("The category wasn't deleted. Please try again."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (create.isPending) return;
    const parsed = categoryInputSchema.safeParse({ label, value: slugPreview });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid category name");
      return;
    }
    const existing = categories.data ?? CATEGORIES;
    if (existing.some((c) => c.value === parsed.data.value)) {
      setError("A category with this name already exists");
      return;
    }
    setError(null);
    create.mutate(parsed.data);
  }

  function handleRenameSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editing || rename.isPending) return;
    const parsed = categoryInputSchema.safeParse({ label: editLabel, value: editing.value });
    if (!parsed.success) {
      setEditError(parsed.error.issues[0]?.message ?? "Enter a valid category name");
      return;
    }
    setEditError(null);
    rename.mutate({ category: editing, newLabel: parsed.data.label });
  }

  const items = categories.data ?? [];

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border bg-card p-6 sm:p-7"
      >
        <h2 className="text-lg font-semibold tracking-tight">Add a category</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Changes update the Shop filter row and product form right away.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <Label htmlFor="c-label">Category name</Label>
            <Input
              id="c-label"
              placeholder="e.g. Fitness, Kitchen, Watches"
              value={label}
              maxLength={50}
              onChange={(e) => {
                setLabel(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>
          <Button
            type="submit"
            disabled={create.isPending}
            className="rounded-full bg-brand-gradient text-on-brand hover:brightness-110"
          >
            <Plus /> {create.isPending ? "Adding…" : "Add category"}
          </Button>
        </div>
        {slugPreview ? (
          <p className="mt-2.5 text-xs text-muted-foreground">Filter slug: {slugPreview}</p>
        ) : null}
        {error ? <p className="mt-2.5 text-sm text-destructive">{error}</p> : null}
      </form>

      {categories.isPending ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Loading categories…</p>
      ) : categories.isError ? (
        <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
          <p className="text-sm font-medium text-foreground">We couldn't load the categories</p>
          <p className="mt-1.5 text-sm text-muted-foreground">Refresh the page to try again.</p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
          <p className="font-medium">No categories yet</p>
          <p className="mt-1.5 text-sm text-muted-foreground">Add a category above to get started.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => (
            <li
              key={c.value}
              className="flex items-center justify-between gap-4 rounded-2xl border bg-card px-5 py-4 transition-colors hover:border-foreground/15"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{c.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{c.value}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 rounded-full"
                  aria-label={`Edit category ${c.label}`}
                  onClick={() => {
                    setEditing(c);
                    setEditLabel(c.label);
                    setEditError(null);
                  }}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 rounded-full text-destructive hover:text-destructive"
                  aria-label={`Delete category ${c.label}`}
                  disabled={remove.isPending}
                  onClick={() => setDeleting(c)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditing(null);
            setEditError(null);
          }
        }}
      >
        <DialogContent className="rounded-2xl p-6 sm:max-w-md sm:p-7">
          <DialogHeader>
            <DialogTitle>Edit category</DialogTitle>
            <DialogDescription>
              Rename "{editing?.label}". The filter slug stays "{editing?.value}" so existing
              products stay linked.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRenameSubmit} noValidate className="mt-2 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="c-edit-label">Category name</Label>
              <Input
                id="c-edit-label"
                value={editLabel}
                maxLength={50}
                onChange={(e) => {
                  setEditLabel(e.target.value);
                  if (editError) setEditError(null);
                }}
              />
              {editError ? <p className="text-sm text-destructive">{editError}</p> : null}
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="ghost"
                className="rounded-full"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={rename.isPending}
                className="rounded-full bg-brand-gradient text-on-brand hover:brightness-110"
              >
                {rename.isPending ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? undefined : setDeleting(null))}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this category?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleting?.label}" will be removed from the Shop filter row and product form.
              Products already using it will remain in the store.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleting) remove.mutate(deleting);
                setDeleting(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const ALL_VALUE = "__all__";

function ShowcasePanel() {
  const queryClient = useQueryClient();
  const settings = useQuery(showcaseSettingsQuery);
  const categories = useQuery(categoriesQuery);
  const recent = useQuery(recentProductsQuery);

  const [category, setCategory] = useState("");
  const [platform, setPlatform] = useState("");
  const [brand, setBrand] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings.data) return;
    setCategory(settings.data.category);
    setPlatform(settings.data.platform);
    setBrand(settings.data.brand);
  }, [settings.data]);

  const save = useMutation({
    mutationFn: async (input: { category: string; brand: string; platform: string }) => {
      const path = "settings/showcase";
      try {
        await setDoc(doc(db, "settings", "showcase"), {
          category: input.category,
          brand: input.brand,
          platform: input.platform,
          updated_at: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["settings", "showcase"] });
      toast.success("Travelling strip updated");
    },
    onError: () => toast.error("Could not save travelling strip settings. Please try again."),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (save.isPending) return;
    const parsed = showcaseSettingsSchema.safeParse({ category, brand, platform });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your strip settings");
      return;
    }
    setError(null);
    save.mutate(parsed.data);
  }

  const categoryList = categories.data ?? CATEGORIES;
  const previewMatches = filterShowcaseProducts(recent.data ?? [], {
    category,
    brand,
    platform,
    updated_at: "",
  });

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-w-3xl space-y-7 rounded-2xl border bg-card p-6 sm:p-8"
    >
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Travelling images strip</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Products marked <strong className="font-medium text-foreground">Trending</strong> always
          appear first. Filter below to include more products automatically.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="s-category">Category</Label>
          <Select
            value={category || ALL_VALUE}
            onValueChange={(v) => setCategory(v === ALL_VALUE ? "" : v)}
          >
            <SelectTrigger id="s-category">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All categories</SelectItem>
              {categoryList.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="s-platform">Platform</Label>
          <Select
            value={platform || ALL_VALUE}
            onValueChange={(v) => setPlatform(v === ALL_VALUE ? "" : v)}
          >
            <SelectTrigger id="s-platform">
              <SelectValue placeholder="All platforms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All platforms</SelectItem>
              {PLATFORMS.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="s-brand">Brand filter (optional)</Label>
        <Input
          id="s-brand"
          placeholder="e.g. boAt, Samsung, Nike (leave blank for all brands)"
          value={brand}
          maxLength={60}
          onChange={(e) => {
            setBrand(e.target.value);
            if (error) setError(null);
          }}
        />
        <p className="text-xs text-muted-foreground">
          Matches products whose brand, name, or niche contains this text.
        </p>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="rounded-xl border border-dashed bg-muted/30 px-4 py-3.5 text-sm text-muted-foreground">
        {previewMatches.length > 0 ? (
          <span>
            <strong className="font-medium text-foreground">{previewMatches.length}</strong>{" "}
            {previewMatches.length === 1 ? "product" : "products"} will scroll in the strip:{" "}
            {previewMatches
              .slice(0, 4)
              .map((p) => p.name)
              .join(", ")}
            {previewMatches.length > 4 ? "…" : ""}
          </span>
        ) : (
          <span>
            No live products match these filters yet — demo showcase cards will scroll until you
            add matching products.
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <Button
          type="submit"
          disabled={save.isPending || settings.isPending}
          className="rounded-full bg-brand-gradient text-on-brand hover:brightness-110"
        >
          {save.isPending ? "Saving…" : "Save strip settings"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="rounded-full"
          disabled={save.isPending}
          onClick={() => {
            setCategory("");
            setPlatform("");
            setBrand("");
            setError(null);
          }}
        >
          Reset to all
        </Button>
      </div>
    </form>
  );
}

function mapMessageDoc(id: string, data: Record<string, unknown>): ContactMessage {
  return {
    id,
    name: typeof data["name"] === "string" ? data["name"] : "",
    email: typeof data["email"] === "string" ? data["email"] : "",
    message: typeof data["message"] === "string" ? data["message"] : "",
    created_at: toIsoString(data["created_at"]),
  };
}

function MessagesPanel() {
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState<ContactMessage | null>(null);

  const messages = useQuery({
    queryKey: ["contact-messages"],
    queryFn: async (): Promise<ContactMessage[]> => {
      try {
        const q = query(
          collection(db, "contact_messages"),
          orderBy("created_at", "desc"),
          limit(100),
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => mapMessageDoc(d.id, d.data() as Record<string, unknown>));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, "contact_messages");
      }
    },
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const path = `contact_messages/${id}`;
      try {
        await deleteDoc(doc(db, "contact_messages", id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["contact-messages"] }),
        queryClient.invalidateQueries({ queryKey: ["contact-messages", "count"] }),
      ]);
      toast.success("Message deleted");
    },
    onError: () => toast.error("The message wasn't deleted. Please try again."),
  });

  if (messages.isPending) {
    return <p className="py-16 text-center text-sm text-muted-foreground">Loading messages…</p>;
  }
  if (messages.isError) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
        <p className="text-sm font-medium text-foreground">We couldn't load the messages</p>
        <p className="mt-1.5 text-sm text-muted-foreground">Refresh the page to try again.</p>
      </div>
    );
  }
  if (messages.data.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
        <p className="font-medium">No messages yet</p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Requests sent from the form show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground tabular-nums">
        Latest {messages.data.length} {messages.data.length === 1 ? "message" : "messages"}, newest
        first
      </p>
      <ul className="space-y-4">
        {messages.data.map((m) => {
          const cleanEmail = m.email.replace(/[\r\n]/g, "");
          return (
            <li
              key={m.id}
              className="rounded-2xl border bg-card p-6 transition-colors hover:border-foreground/15"
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-semibold">{m.name}</p>
                  <a
                    href={`mailto:${encodeURIComponent(cleanEmail)}`}
                    className="block truncate text-sm text-primary hover:underline"
                  >
                    {cleanEmail}
                  </a>
                  <p className="text-xs text-muted-foreground">{formatMessageDate(m.created_at)}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 shrink-0 rounded-full text-destructive hover:text-destructive"
                  aria-label={`Delete message from ${m.name}`}
                  disabled={remove.isPending}
                  onClick={() => setDeleting(m)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <p className="mt-4 whitespace-pre-line border-t pt-4 text-sm leading-relaxed text-foreground/90">
                {m.message}
              </p>
            </li>
          );
        })}
      </ul>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? undefined : setDeleting(null))}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this message?</AlertDialogTitle>
            <AlertDialogDescription>
              The request from "{deleting?.name}" will be permanently removed. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleting) remove.mutate(deleting.id);
                setDeleting(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
