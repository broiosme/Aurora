// =========================================
// AURORA CONFIG — Supabase Credentials
// =========================================
// Anon key aman untuk client-side (public). Jangan commit service_role key.

export const SUPABASE_URL = "https://xsusgbpofarfdofeewkp.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhzdXNnYnBvZmFyZmRvZmVld2twIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAyNzgxNDMsImV4cCI6MjEwNTg1NDE0M30.y--VDoFpWg5EE7MaBARezLD-gUvRRiyfpLb2PKN8IwE";

// Couple account (Opsi B — Single Shared Account)
export const COUPLE_EMAIL = "aurora@couple.local";
export const COUPLE_PASSWORD = "020509";

// Storage bucket name
export const STORAGE_BUCKET = "aurora-images";

// Fallback: tetap gunakan localStorage sebagai cache jika Supabase down
export const USE_LOCAL_CACHE_FALLBACK = true;
