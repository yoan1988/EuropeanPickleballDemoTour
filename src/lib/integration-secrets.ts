import { createAdminClient } from "@/lib/supabase/admin";

export async function getIntegrationSecret(key: string): Promise<string> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("integration_secrets")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    if (error) {
      console.error(`Failed to load integration secret ${key}:`, error.message);
      return "";
    }
    return ((data as { value?: string } | null)?.value ?? "").trim();
  } catch (error) {
    console.error(`Integration secret lookup failed for ${key}:`, error);
    return "";
  }
}
