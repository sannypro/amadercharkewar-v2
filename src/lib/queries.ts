import { publicReadOptions, publicReadSignal } from "./public-read-policy";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const villagesQuery = queryOptions({
    ...publicReadOptions,
  queryKey: ["villages"],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase
      .from("villages")
      .select("id, slug, name_bn, verification_status, updated_at, wards(number)")
      .order("name_bn").retry(false).abortSignal(publicReadSignal(signal));
    if (error) throw error;
    return (data ?? []).sort((a, b) => (a.wards?.number ?? 0) - (b.wards?.number ?? 0));
  },
});

export const statsQuery = queryOptions({
    ...publicReadOptions,
  queryKey: ["stats"],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase.rpc("public_stats").retry(false).abortSignal(publicReadSignal(signal));
    if (error) throw error;
    return data as { wards: number; villages: number; complaints_total: number; complaints_resolved: number };
  },
});

export function publishedQuery<T extends "notices" | "news" | "projects" | "documents" | "financial_records">(table: T, limit = 50) {
  return queryOptions({
    ...publicReadOptions,
    queryKey: [table, limit],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.from(table).select("*").eq("is_published" as never, true as never).order("created_at", { ascending: false }).limit(limit).retry(false).abortSignal(publicReadSignal(signal));
      if (error) throw error;
      return data as any[];
    },
  });
}

export const publicComplaintsQuery = (villageId?: string) =>
  queryOptions({
    ...publicReadOptions,
    queryKey: ["public-complaints", villageId ?? "all"],
    queryFn: async ({ signal }) => {
      let q = supabase
        .from("complaints")
        .select("id, tracking_no, title, category, status, created_at, villages(name_bn, slug)")
        .eq("is_published", true)
        .eq("wants_public", true)
        .order("created_at", { ascending: false })
        .limit(30);
      if (villageId) q = q.eq("village_id", villageId);
      const { data, error } = await q.retry(false).abortSignal(publicReadSignal(signal));
      if (error) throw error;
      return data ?? [];
    },
  });
