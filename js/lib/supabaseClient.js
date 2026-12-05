// =========================================
// SUPABASE CLIENT — Aurora
// js/lib/supabaseClient.js
// =========================================
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../config.js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: "aurora-supabase-auth",
  },
});

// Helper: apakah user sudah login?
export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.warn("[Supabase] getSession error:", error);
    return null;
  }
  return data.session;
}

export async function getUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

// Cek apakah tabel sudah ada (untuk error handling yang ramah)
export function isTableNotFoundError(error) {
  return error && (error.code === "42P01" || error.message?.includes("does not exist"));
}
