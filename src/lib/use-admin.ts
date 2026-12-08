import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { getCachedSignedUrl } from "@/lib/signed-url";

export function useIsAdmin() {
  const { isAdmin, loading } = useAuth();
  return { isAdmin, loading };
}

export function useIsSuperAdmin() {
  const { isSuperAdmin, loading } = useAuth();
  return { isSuperAdmin, loading };
}

export async function getSignedThumbnailUrl(path: string | null): Promise<string | null> {
  return getCachedSignedUrl(path, "course-thumbnails");
}