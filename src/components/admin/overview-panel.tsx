import { useQuery } from "@tanstack/react-query";
import { collection, getCountFromServer } from "firebase/firestore";
import { Eye, HardDrive, MessageSquare, MousePointerClick, Package } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { PlatformBadge } from "@/components/platform-badge";
import { buildLast7Days, dailyAnalyticsQuery, todayDateKey } from "@/lib/analytics";
import { PLATFORMS } from "@/lib/catalog";
import { db } from "@/lib/firebase";
import {
  formatStorageBytes,
  getFirestoreImageStorageUsage,
  MAX_FIRESTORE_STORAGE_BYTES,
  type FirestoreStorageUsage,
} from "@/lib/firestore-images";
import { handleFirestoreError, OperationType } from "@/lib/firestore-reporting";
import { categoriesQuery, productListQuery } from "@/lib/products.queries";

function formatShortDay(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
}: {
  label: string;
  value: string;
  sublabel: string;
  icon: typeof Eye;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 transition-colors hover:border-foreground/15 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-muted-foreground sm:text-sm">
          {label}
        </p>
        <Icon className="size-4 shrink-0 text-muted-foreground/70" aria-hidden="true" />
      </div>
      <p className="mt-4 font-display text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
        {value}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{sublabel}</p>
    </div>
  );
}

export function OverviewPanel() {
  const analytics = useQuery(dailyAnalyticsQuery);
  const products = useQuery(productListQuery({}));
  const categories = useQuery(categoriesQuery);
  const messageCount = useQuery({
    queryKey: ["contact-messages", "count"],
    queryFn: async (): Promise<number> => {
      try {
        const snap = await getCountFromServer(collection(db, "contact_messages"));
        return snap.data().count;
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, "contact_messages");
      }
    },
  });
  const storageUsage = useQuery({
    queryKey: ["storage-usage"],
    queryFn: getFirestoreImageStorageUsage,
  });

  const rows = analytics.data ?? [];
  const todayKey = todayDateKey();
  const todayRow = rows.find((r) => r.date === todayKey);
  const visitsToday = todayRow?.visits ?? 0;
  const totalVisits = rows.reduce((sum, r) => sum + r.visits, 0);
  const totalClicks = rows.reduce((sum, r) => sum + r.clicks, 0);
  const clickRate = totalVisits > 0 ? Math.round((totalClicks / totalVisits) * 100) : 0;

  const chartData = buildLast7Days(rows).map((r) => ({
    day: formatShortDay(r.date),
    Visits: r.visits,
    Clicks: r.clicks,
  }));

  const productItems = products.data?.items ?? [];
  const totalProducts = products.data?.total;
  const totalCategories = categories.data?.length;
  const totalMessages = messageCount.data;
  const isPlatformSampled =
    typeof totalProducts === "number" && totalProducts > productItems.length;

  const platformDenominator = productItems.length;
  const platformCounts = PLATFORMS.map((p) => ({
    value: p.value,
    label: p.label,
    count: productItems.filter((item) => item.platform === p.value).length,
  }));

  const catalogValue = products.isError
    ? "—"
    : typeof totalProducts === "number"
      ? totalProducts.toLocaleString("en-IN")
      : "…";

  const catalogSublabel = products.isError
    ? "Could not load catalog count"
    : [
        categories.isError
          ? "categories unavailable"
          : typeof totalCategories === "number"
            ? `${totalCategories} categories`
            : "… categories",
        messageCount.isError
          ? "messages unavailable"
          : typeof totalMessages === "number"
            ? `${totalMessages} ${totalMessages === 1 ? "message" : "messages"}`
            : "… messages",
      ].join(" · ");

  if (analytics.isPending) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading website overview…
      </div>
    );
  }

  if (analytics.isError) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-16 text-center">
        <p className="text-sm font-medium text-foreground">Couldn't load the website overview</p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Please refresh the page to try again.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        <StatCard
          label="Visits today"
          value={visitsToday.toLocaleString("en-IN")}
          sublabel="Unique sessions today"
          icon={Eye}
        />
        <StatCard
          label="30-day visits"
          value={totalVisits.toLocaleString("en-IN")}
          sublabel={`Across ${rows.length || 1} active ${rows.length === 1 ? "day" : "days"}`}
          icon={Eye}
        />
        <StatCard
          label="Buy clicks"
          value={totalClicks.toLocaleString("en-IN")}
          sublabel={`${clickRate}% click-through rate`}
          icon={MousePointerClick}
        />
        <StatCard
          label="Catalog"
          value={catalogValue}
          sublabel={catalogSublabel}
          icon={Package}
        />
      </div>

      <StorageUsageCard query={storageUsage} />

      <section
        aria-labelledby="overview-chart-heading"
        className="rounded-2xl border bg-card p-6 sm:p-8"
      >
        <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2
              id="overview-chart-heading"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              Visits &amp; Buy clicks
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">Last 7 days · live from Firestore</p>
          </div>
          <div className="flex items-center gap-5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              Visits
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-2 rounded-full bg-muted-foreground/45" aria-hidden="true" />
              Buy clicks
            </span>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                fontSize={12}
                tickMargin={10}
                className="fill-muted-foreground"
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                fontSize={12}
                tickMargin={8}
                className="fill-muted-foreground"
              />
              <Tooltip
                cursor={{ fill: "var(--muted)", opacity: 0.45 }}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid var(--border)",
                  background: "var(--card)",
                  color: "var(--foreground)",
                  boxShadow: "none",
                }}
              />
              <Bar dataKey="Visits" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Bar
                dataKey="Clicks"
                fill="var(--muted-foreground)"
                fillOpacity={0.45}
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section
          aria-labelledby="platform-breakdown-heading"
          className="rounded-2xl border bg-card p-6 sm:p-7"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2
              id="platform-breakdown-heading"
              className="text-base font-semibold tracking-tight"
            >
              Products by platform
            </h2>
            {isPlatformSampled ? (
              <span className="text-xs text-muted-foreground">Latest {productItems.length}</span>
            ) : null}
          </div>
          {products.isError ? (
            <p className="mt-6 text-sm text-destructive">
              Could not load platform counts right now.
            </p>
          ) : (
            <ul className="mt-6 space-y-5">
              {platformCounts.map((p) => {
                const pct =
                  platformDenominator > 0 ? Math.round((p.count / platformDenominator) * 100) : 0;
                return (
                  <li key={p.value} className="space-y-2">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <PlatformBadge platform={p.value} className="px-2.5 py-0.5 text-[10px]" />
                      <span className="font-medium tabular-nums">
                        {p.count}{" "}
                        <span className="text-xs font-normal text-muted-foreground">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-brand-gradient transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="requests-heading"
          className="flex flex-col justify-between gap-6 rounded-2xl border bg-card p-6 sm:p-7"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 id="requests-heading" className="text-base font-semibold tracking-tight">
                Product listing requests
              </h2>
              <MessageSquare className="size-4 text-muted-foreground/70" aria-hidden="true" />
            </div>
            {messageCount.isError ? (
              <p className="mt-5 text-sm text-destructive">
                Could not load request count. Open Messages to retry.
              </p>
            ) : (
              <>
                <p className="mt-4 font-display text-4xl font-semibold tracking-tight tabular-nums">
                  {typeof totalMessages === "number" ? totalMessages.toLocaleString("en-IN") : "…"}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {totalMessages === 0
                    ? "Visitor requests submitted from the form will appear in the Messages tab."
                    : "Review incoming requests in the Messages tab to add new picks."}
                </p>
              </>
            )}
          </div>
          <p className="border-t pt-4 text-xs leading-relaxed text-muted-foreground">
            Visits count once per browser session each day so refreshes don't inflate totals.
          </p>
        </section>
      </div>
    </div>
  );
}

function StorageUsageCard({
  query,
}: {
  query: ReturnType<typeof useQuery<FirestoreStorageUsage>>;
}) {
  const data = query.data;
  const limitBytes = data?.limitBytes ?? MAX_FIRESTORE_STORAGE_BYTES;
  const usedBytes = data?.usedBytes ?? 0;
  const fileCount = data?.fileCount ?? 0;
  const pct = limitBytes > 0 ? Math.min(100, Math.round((usedBytes / limitBytes) * 1000) / 10) : 0;
  const isFull = usedBytes >= limitBytes;
  const isNearFull = !isFull && pct >= 80;

  return (
    <section
      aria-labelledby="storage-usage-heading"
      className="rounded-2xl border bg-card p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <HardDrive className="size-4 shrink-0 text-muted-foreground/70" aria-hidden="true" />
          <div>
            <h2 id="storage-usage-heading" className="text-base font-semibold tracking-tight">
              Image storage
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {fileCount} {fileCount === 1 ? "image" : "images"} stored · Auto-compressed in Firebase
            </p>
          </div>
        </div>
        {data ? (
          <p className="text-sm font-medium tabular-nums">
            {formatStorageBytes(usedBytes)}{" "}
            <span className="font-normal text-muted-foreground">
              / {formatStorageBytes(limitBytes)} ({pct}%)
            </span>
          </p>
        ) : null}
      </div>

      {query.isPending ? (
        <p className="mt-5 text-xs text-muted-foreground">Checking storage usage…</p>
      ) : query.isError ? (
        <p className="mt-5 text-xs text-destructive">
          Could not load storage usage right now. Refresh to try again.
        </p>
      ) : (
        <div className="mt-5 space-y-2.5">
          <div
            className="h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Firebase image storage used"
          >
            <div
              className={`h-full rounded-full transition-all ${
                isFull
                  ? "bg-destructive"
                  : isNearFull
                    ? "bg-amber-500"
                    : "bg-brand-gradient"
              }`}
              style={{ width: `${Math.max(usedBytes > 0 ? 1.5 : 0, pct)}%` }}
            />
          </div>
          {isFull ? (
            <p className="text-xs font-medium text-destructive">
              1 GB storage limit is full. Delete unused images before uploading more.
            </p>
          ) : isNearFull ? (
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Storage is over 80% full. Consider removing unused images soon.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {formatStorageBytes(Math.max(0, limitBytes - usedBytes))} remaining of 1 GB · Max 5 MB
              per raw photo before compression.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
