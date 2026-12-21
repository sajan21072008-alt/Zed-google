import { queryOptions } from "@tanstack/react-query";
import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { handleFirestoreError, OperationType } from "@/lib/firestore-errors";

const ANALYTICS_COLLECTION = "analytics_daily";
const VISIT_SESSION_KEY = "zed_visit_date";

export interface DailyAnalytics {
  date: string;
  visits: number;
  clicks: number;
}

export function todayDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** Records one storefront visit per browser tab session per UTC day. */
export async function recordSiteVisit(): Promise<void> {
  if (typeof window === "undefined") return;
  const dateKey = todayDateKey();
  try {
    if (window.sessionStorage.getItem(VISIT_SESSION_KEY) === dateKey) return;
    window.sessionStorage.setItem(VISIT_SESSION_KEY, dateKey);
    await setDoc(
      doc(db, ANALYTICS_COLLECTION, dateKey),
      {
        date: dateKey,
        visits: increment(1),
        clicks: increment(0),
        updated_at: serverTimestamp(),
      },
      { merge: true },
    );
  } catch {
    // Analytics must never interrupt shopping.
  }
}

/** Records one outbound affiliate Buy button click for today. */
export async function recordBuyClick(): Promise<void> {
  if (typeof window === "undefined") return;
  const dateKey = todayDateKey();
  try {
    await setDoc(
      doc(db, ANALYTICS_COLLECTION, dateKey),
      {
        date: dateKey,
        visits: increment(0),
        clicks: increment(1),
        updated_at: serverTimestamp(),
      },
      { merge: true },
    );
  } catch {
    // Analytics must never block the outbound link.
  }
}

/** Fetches the latest 30 days of website traffic stats (admin only). */
export const dailyAnalyticsQuery = queryOptions({
  queryKey: ["analytics", "daily"],
  queryFn: async (): Promise<DailyAnalytics[]> => {
    try {
      const q = query(
        collection(db, ANALYTICS_COLLECTION),
        orderBy("date", "desc"),
        limit(30),
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            date: typeof data["date"] === "string" ? data["date"] : d.id,
            visits: typeof data["visits"] === "number" ? data["visits"] : 0,
            clicks: typeof data["clicks"] === "number" ? data["clicks"] : 0,
          };
        })
        .sort((a, b) => a.date.localeCompare(b.date));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, ANALYTICS_COLLECTION);
    }
  },
});

/** Builds a contiguous 7-day series ending today, filling missing days with zeros. */
export function buildLast7Days(rows: DailyAnalytics[]): DailyAnalytics[] {
  const map = new Map(rows.map((r) => [r.date, r]));
  const result: DailyAnalytics[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = todayDateKey(d);
    const existing = map.get(key);
    result.push(existing ?? { date: key, visits: 0, clicks: 0 });
  }
  return result;
}
