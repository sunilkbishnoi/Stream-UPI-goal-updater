// Frontend Supabase client. Only the project URL and publishable key belong in
// Vite env. Never put a service-role key in a VITE_ variable.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { readSupabasePublicConfig } from "@/lib/supabaseConfig";

const config = readSupabasePublicConfig();

export const supabaseConfig = config;
export const isSupabaseConfigured = config.status === "configured";

// createClient throws when the publishable key is missing. Use an inert local
// placeholder only so the module can load; App blocks all backend calls until
// both public env vars are present and the project host answers.
const clientUrl = isSupabaseConfigured ? config.url : "https://supabase-unconfigured.invalid";
const clientKey = isSupabaseConfigured ? config.publishableKey : "unconfigured";

export const supabase: SupabaseClient<Database> = createClient<Database>(clientUrl, clientKey, {
  auth: {
    storage: localStorage,
    persistSession: isSupabaseConfigured,
    autoRefreshToken: isSupabaseConfigured,
    detectSessionInUrl: isSupabaseConfigured,
  },
});
