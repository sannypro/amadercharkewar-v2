import { queryOptions } from "@tanstack/react-query";
import { publicReadOptions, publicReadSignal } from "./public-read-policy";
import { supabase } from "@/integrations/supabase/client";

/** Shared public read options so layout, gates and pages reuse one cache entry each. */
export const featureFlagsQuery = queryOptions({
  ...publicReadOptions,
  queryKey: ["feature-flags"],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase.from("feature_flags").select("*").retry(false).abortSignal(publicReadSignal(signal));
    if (error) throw error;
    return data ?? null;
  },
});

export const pageVisibilityQuery = queryOptions({
  ...publicReadOptions,
  queryKey: ["page-visibility"],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase.from("page_visibility").select("*").retry(false).abortSignal(publicReadSignal(signal));
    if (error) throw error;
    return data ?? null;
  },
});

export const siteSettingsQuery = queryOptions({
  ...publicReadOptions,
  queryKey: ["site-settings"],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase.from("site_settings").select("key, value").retry(false).abortSignal(publicReadSignal(signal));
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((s) => [s.key, s.value ?? ""])) as Record<string, string>;
  },
});

export const menuItemsQuery = queryOptions({
  ...publicReadOptions,
  queryKey: ["menu-items"],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase.from("menu_items").select("id, label, url, parent_id, sort_order").eq("enabled", true).order("sort_order").retry(false).abortSignal(publicReadSignal(signal));
    if (error) throw error;
    return (data ?? []).filter((m) => !m.parent_id);
  },
});

export const homepageSectionsQuery = queryOptions({
  ...publicReadOptions,
  queryKey: ["homepage-sections"],
  queryFn: async ({ signal }) => {
    const { data, error } = await supabase.from("homepage_sections").select("*").eq("enabled", true).order("sort_order").retry(false).abortSignal(publicReadSignal(signal));
    if (error) throw error;
    return data ?? [];
  },
});

/** Independent reads start together; failures reach the route error boundary. */
export async function preload(reads: Promise<unknown>[]) {
  await Promise.all(reads);
}

/** Query keys refreshed after the owner saves public website content. */
export const PUBLIC_CONTENT_KEYS = [["site-settings"], ["website-published-content"], ["contact-public-text"], ["homepage-sections"], ["menu-items"], ["civic-public"]] as const;
