import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Cached signed URLs for private storage images.
 * Re-using the same signed URL lets the browser serve the image from its HTTP
 * cache on every later page, instead of downloading it again with a new token.
 */
const TTL_SECONDS = 60 * 60 * 6;
const MIN_REMAINING_MS = 10 * 60 * 1000;
const STORE_KEY = "jbit-signed-urls:v1";

type Entry = { url: string; exp: number };
const mem = new Map<string, Entry>();
const inflight = new Map<string, Promise<string | null>>();
let restored = false;

function restore() {
  if (restored || typeof window === "undefined") return;
  restored = true;
  try {
    const raw = window.sessionStorage.getItem(STORE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, Entry>;
    const now = Date.now();
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v.url === "string" && v.exp - now > MIN_REMAINING_MS) mem.set(k, v);
    }
  } catch {
    /* ignore */
  }
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(mem)));
  } catch {
    /* ignore */
  }
}

export function peekSignedUrl(path: string | null | undefined, bucket = "course-thumbnails"): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  restore();
  const e = mem.get(`${bucket}:${path}`);
  return e && e.exp - Date.now() > MIN_REMAINING_MS ? e.url : null;
}

export async function getCachedSignedUrl(
  path: string | null | undefined,
  bucket = "course-thumbnails",
): Promise<string | null> {
  if (!path) return null;
  const hit = peekSignedUrl(path, bucket);
  if (hit) return hit;
  const key = `${bucket}:${path}`;
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = supabase.storage
    .from(bucket)
    .createSignedUrl(path, TTL_SECONDS)
    .then(({ data }) => {
      const url = data?.signedUrl ?? null;
      if (url) {
        mem.set(key, { url, exp: Date.now() + TTL_SECONDS * 1000 });
        persist();
      }
      return url;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

/** Returns the signed URL for `path`; never returns a URL that belongs to a previous path. */
export function useSignedUrl(path: string | null | undefined, bucket = "course-thumbnails"): string | null {
  const p = path ?? null;
  const [state, setState] = useState<{ path: string | null; url: string | null }>(() => ({
    path: p,
    url: p && p.startsWith("http") ? p : null,
  }));
  useEffect(() => {
    let alive = true;
    const cached = peekSignedUrl(p, bucket);
    setState({ path: p, url: cached });
    if (cached || !p) return;
    getCachedSignedUrl(p, bucket).then((url) => {
      if (alive) setState({ path: p, url });
    });
    return () => {
      alive = false;
    };
  }, [p, bucket]);
  return state.path === p ? state.url : null;
}
