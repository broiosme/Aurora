// =========================================
// PLAYLIST DATA — Our Love Soundtrack (Supabase)
// =========================================
import { supabase } from "../lib/supabaseClient.js";
import { USE_LOCAL_CACHE_FALLBACK } from "../config.js";

const PLAYLIST_STORAGE_KEY = "aurora_playlist_songs_v2";
const CACHE_KEY = "aurora_cache_playlist";

export const initialPlaylist = [];

export function extractSpotifyId(input) {
    if (!input) return "";
    const str = input.trim();
    const urlMatch = str.match(/track\/([a-zA-Z0-9]{22})/);
    if (urlMatch && urlMatch[1]) return urlMatch[1];
    const uriMatch = str.match(/spotify:track:([a-zA-Z0-9]{22})/);
    if (uriMatch && uriMatch[1]) return uriMatch[1];
    if (/^[a-zA-Z0-9]{22}$/.test(str)) return str;
    const cleaned = str.split("?")[0].split("/").pop();
    return cleaned || str;
}

function mapRow(row) {
    return {
        id: row.id,
        title: row.title,
        artist: row.artist,
        spotifyId: row.spotify_id || row.spotifyId,
        color: row.color,
        memory: row.memory,
        date: row.date,
        emoji: row.emoji,
        tag: row.tag,
        isFavorite: row.is_favorite ?? row.isFavorite ?? false,
    };
}
function toRow(song, owner_id) {
    return {
        id: song.id,
        title: song.title,
        artist: song.artist,
        spotify_id: extractSpotifyId(song.spotifyId || song.spotify_id),
        color: song.color,
        memory: song.memory,
        date: song.date,
        emoji: song.emoji,
        tag: song.tag,
        is_favorite: !!song.isFavorite,
        owner_id,
    };
}
async function getOwnerId() {
    try { const { data } = await supabase.auth.getSession(); return data?.session?.user?.id || null; } catch { return null; }
}
function getLocal() {
    try {
        const stored = localStorage.getItem(PLAYLIST_STORAGE_KEY);
        if (stored) { const p = JSON.parse(stored); if (Array.isArray(p) && p.length) return p; }
    } catch {}
    return [...initialPlaylist];
}
function saveLocal(songs) {
    try { localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(songs)); localStorage.setItem(CACHE_KEY, JSON.stringify(songs)); } catch {}
}

export async function getAllSongs() {
    try {
        const { data, error } = await supabase.from("songs").select("*").order("created_at", { ascending: false });
        if (error) throw error;
        if (!data || data.length === 0) {
            if (USE_LOCAL_CACHE_FALLBACK) return getLocal();
            return [];
        }
        const mapped = data.map(mapRow);
        saveLocal(mapped);
        return mapped;
    } catch (e) {
        console.warn("[Playlist] Supabase fetch gagal, fallback LS:", e?.message);
        if (!USE_LOCAL_CACHE_FALLBACK) return [];
        try { const c = localStorage.getItem(CACHE_KEY); if (c) return JSON.parse(c); } catch {}
        return getLocal();
    }
}

export function getAllSongsSync() {
    return getLocal();
}

export async function addCustomSong(song) {
    const owner_id = await getOwnerId();
    const row = toRow(song, owner_id);
    try {
        const { data, error } = await supabase.from("songs").insert(row).select().single();
        if (error) throw error;
        const mapped = mapRow(data);
        const current = await getAllSongs().catch(() => getLocal());
        const updated = [mapped, ...current.filter(s => s.id !== mapped.id)];
        saveLocal(updated);
        return updated;
    } catch (e) {
        console.warn("[Playlist] add gagal, fallback LS:", e?.message);
        const songs = getLocal();
        songs.unshift(song);
        saveLocal(songs);
        return songs;
    }
}

export async function deleteSong(songId) {
    try {
        const { error } = await supabase.from("songs").delete().eq("id", songId);
        if (error) throw error;
        const remaining = (await getAllSongs().catch(() => getLocal())).filter(s => s.id !== songId);
        const local = getLocal().filter(s => s.id !== songId);
        saveLocal(local);
        return local;
    } catch (e) {
        console.warn("[Playlist] delete gagal, fallback LS:", e?.message);
        const songs = getLocal().filter(s => s.id !== songId);
        saveLocal(songs);
        return songs;
    }
}
export async function deleteCustomSong(songId) { return deleteSong(songId); }

export async function toggleFavorite(songId) {
    try {
        const { data: existing, error: fetchErr } = await supabase.from("songs").select("is_favorite").eq("id", songId).single();
        if (fetchErr) throw fetchErr;
        const newVal = !existing.is_favorite;
        const { error: updErr } = await supabase.from("songs").update({ is_favorite: newVal }).eq("id", songId);
        if (updErr) throw updErr;
        const songs = await getAllSongs().catch(() => getLocal());
        const local = getLocal();
        const idx = local.findIndex(s => s.id === songId);
        if (idx >= 0) { local[idx].isFavorite = newVal; saveLocal(local); }
        return songs;
    } catch (e) {
        console.warn("[Playlist] toggleFav gagal, fallback LS:", e?.message);
        const songs = getLocal();
        const s = songs.find(x => x.id === songId);
        if (s) s.isFavorite = !s.isFavorite;
        saveLocal(songs);
        return songs;
    }
}
