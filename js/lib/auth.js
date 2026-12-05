// =========================================
// AUTH HELPER — Single Shared Couple Account
// js/lib/auth.js
// =========================================
import { supabase, getSession } from "./supabaseClient.js";
import { COUPLE_EMAIL, COUPLE_PASSWORD } from "../config.js";

/**
 * Pastikan user sudah login. Jika belum, coba auto-login dengan akun couple.
 * Jika auto-login gagal (user belum dibuat di dashboard), redirect ke login.html
 */
export async function ensureAuth() {
  const session = await getSession();
  if (session) return session;

  // Coba auto-login dengan akun couple
  const { data, error } = await supabase.auth.signInWithPassword({
    email: COUPLE_EMAIL,
    password: COUPLE_PASSWORD,
  });

  if (!error && data.session) {
    console.log("[Auth] Auto-login berhasil sebagai", COUPLE_EMAIL);
    return data.session;
  }

  console.warn("[Auth] Auto-login gagal:", error?.message);
  // Redirect ke login page jika auto-login gagal
  if (!window.location.pathname.includes("login.html")) {
    window.location.href = "login.html";
  }
  return null;
}

/**
 * Login manual (dipanggil dari login.html)
 */
export async function loginWithCouple(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email || COUPLE_EMAIL,
    password: password || COUPLE_PASSWORD,
  });
  if (error) throw error;
  return data.session;
}

export async function logout() {
  await supabase.auth.signOut();
  window.location.href = "login.html";
}

/**
 * Guard untuk halaman yang butuh auth. Panggil di DOMContentLoaded sebelum fetch data.
 * Jika tidak ada session, redirect ke login.html
 */
export async function requireAuthOrRedirect() {
  const session = await getSession();
  if (!session) {
    // Coba auto-login dulu
    const auto = await supabase.auth.signInWithPassword({
      email: COUPLE_EMAIL,
      password: COUPLE_PASSWORD,
    });
    if (auto.error || !auto.data.session) {
      if (!window.location.pathname.includes("login.html")) {
        window.location.href = "login.html";
      }
      return null;
    }
    return auto.data.session;
  }
  return session;
}

export async function getOwnerId() {
  const session = await getSession();
  return session?.user?.id || null;
}
