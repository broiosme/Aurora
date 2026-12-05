// =========================================
// MIGRATE LOCAL STORAGE → SUPABASE (sekali jalan)
// js/lib/migrateLocalToSupabase.js
// =========================================
import { supabase } from "./supabaseClient.js";

const MIGRATED_FLAG = "aurora_migrated_to_supabase_v1";

export async function migrateLocalToSupabaseIfNeeded() {
  if (localStorage.getItem(MIGRATED_FLAG) === "true") return { migrated: false, reason: "already migrated" };

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { migrated: false, reason: "no session" };
  const owner_id = session.user.id;

  let totalMigrated = 0;
  const results = {};

  // 1. Journey custom memories
  try {
    const raw = localStorage.getItem("aurora_custom_memories");
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) {
        const rows = arr.map(m => ({
          id: m.id,
          date: m.date,
          title: m.title,
          subtitle: m.subtitle || m.tag,
          tag: m.tag,
          icon: m.icon,
          color: m.color,
          image_url: m.image || m.image_url,
          description: m.description || m.story,
          is_default: false,
          owner_id,
        }));
        const { error } = await supabase.from("journey_milestones").upsert(rows, { onConflict: "id" });
        if (error) throw error;
        results.journey = rows.length;
        totalMigrated += rows.length;
      }
    }
  } catch (e) { console.warn("[Migrate] journey failed:", e); results.journey_error = e.message; }

  // 2. Bucket completions
  try {
    const raw = localStorage.getItem("aurora_bucket_list_state");
    if (raw) {
      const obj = JSON.parse(raw);
      const ids = Object.keys(obj).filter(k=>obj[k]);
      if (ids.length) {
        const rows = ids.map(bid => ({ bucket_id: bid, is_completed: true, owner_id }));
        const { error } = await supabase.from("bucket_completions").upsert(rows, { onConflict: "bucket_id,owner_id" });
        if (error) throw error;
        results.bucket = ids.length;
        totalMigrated += ids.length;
      }
    }
  } catch (e) { console.warn("[Migrate] bucket failed:", e); results.bucket_error = e.message; }

  // 3. Songs
  try {
    const raw = localStorage.getItem("aurora_playlist_songs_v2");
    if (raw) {
      const arr = JSON.parse(raw);
      // Hanya migrasi custom (id startsWith custom_) agar tidak duplikat default yang sudah di-seed
      const custom = arr.filter(s => String(s.id).startsWith("custom_"));
      if (custom.length) {
        const rows = custom.map(s => ({
          id: s.id,
          title: s.title,
          artist: s.artist,
          spotify_id: s.spotifyId || s.spotify_id,
          color: s.color,
          memory: s.memory,
          date: s.date,
          emoji: s.emoji,
          tag: s.tag,
          is_favorite: !!s.isFavorite,
          owner_id,
        }));
        const { error } = await supabase.from("songs").upsert(rows, { onConflict: "id" });
        if (error) throw error;
        results.songs = rows.length;
        totalMigrated += rows.length;
      }
    }
  } catch (e) { console.warn("[Migrate] songs failed:", e); results.songs_error = e.message; }

  // 4. Chapters (custom only)
  try {
    const raw = localStorage.getItem("aurora_novel_chapters");
    if (raw) {
      const arr = JSON.parse(raw);
      const custom = arr.filter(c => String(c.id).startsWith("chap_") && !["chap_1","chap_2","chap_3"].includes(c.id));
      if (custom.length) {
        const rows = custom.map(c => ({
          id: c.id,
          chapter_number: c.chapterNumber || c.chapter_number,
          title: c.title,
          author: c.author,
          date: c.date,
          content: c.content,
          owner_id,
        }));
        const { error } = await supabase.from("chapters").upsert(rows, { onConflict: "id" });
        if (error) throw error;
        results.chapters = rows.length;
        totalMigrated += rows.length;
      }
    }
  } catch (e) { console.warn("[Migrate] chapters failed:", e); results.chapters_error = e.message; }

  // 5. Tickets (custom only, bukan default ticket-1..4)
  try {
    const raw = localStorage.getItem("aurora_date_tickets");
    if (raw) {
      const arr = JSON.parse(raw);
      const custom = arr.filter(t => !["ticket-1","ticket-2","ticket-3","ticket-4"].includes(t.id));
      if (custom.length) {
        const rows = custom.map(t => ({
          id: t.id,
          category: t.category,
          title: t.title,
          location: t.location,
          date: t.date,
          code: t.code,
          note: t.note,
          theme: t.theme,
          used: !!t.used,
          owner_id,
        }));
        const { error } = await supabase.from("tickets").upsert(rows, { onConflict: "id" });
        if (error) throw error;
        results.tickets = rows.length;
        totalMigrated += rows.length;
      }
    }
  } catch (e) { console.warn("[Migrate] tickets failed:", e); results.tickets_error = e.message; }

  if (totalMigrated > 0) {
    localStorage.setItem(MIGRATED_FLAG, "true");
    console.log("[Migrate] Selesai, total:", totalMigrated, results);
  } else {
    // Jika tidak ada data custom, tetap flag agar tidak cek lagi tiap load
    // Tapi jangan flag jika belum ada session valid
    if (Object.keys(results).length > 0 || totalMigrated===0) {
      // Cek apakah memang tidak ada data LS — tetap flag
      const hasAnyLS = ["aurora_custom_memories","aurora_bucket_list_state","aurora_playlist_songs_v2","aurora_novel_chapters","aurora_date_tickets"].some(k=>localStorage.getItem(k));
      if (!hasAnyLS) localStorage.setItem(MIGRATED_FLAG, "true");
    }
  }

  return { migrated: totalMigrated>0, totalMigrated, results };
}

export function resetMigrationFlag() {
  localStorage.removeItem(MIGRATED_FLAG);
}
