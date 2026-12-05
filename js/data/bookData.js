// =========================================
// BOOK DATA — Bab cerita novel (Supabase)
// =========================================
import { supabase } from "../lib/supabaseClient.js";
import { USE_LOCAL_CACHE_FALLBACK } from "../config.js";

const BOOK_STORAGE_KEY = "aurora_novel_chapters";
const CACHE_KEY = "aurora_cache_chapters";

export const initialChapters = [];

function mapRow(row) {
    return {
        id: row.id,
        chapterNumber: row.chapter_number ?? row.chapterNumber,
        title: row.title,
        author: row.author,
        date: row.date,
        content: row.content,
    };
}
function toRow(chap, owner_id) {
    return {
        id: chap.id,
        chapter_number: chap.chapterNumber || chap.chapter_number,
        title: chap.title,
        author: chap.author,
        date: chap.date,
        content: chap.content,
        owner_id,
    };
}
async function getOwnerId() {
    try { const { data } = await supabase.auth.getSession(); return data?.session?.user?.id || null; } catch { return null; }
}
function getLocal() {
    try {
        const stored = localStorage.getItem(BOOK_STORAGE_KEY);
        if (stored) { const p = JSON.parse(stored); if (Array.isArray(p)) return p; }
    } catch {}
    return [...initialChapters];
}
function saveLocal(chapters) {
    try { localStorage.setItem(BOOK_STORAGE_KEY, JSON.stringify(chapters)); localStorage.setItem(CACHE_KEY, JSON.stringify(chapters)); } catch {}
}

export async function getStoredChapters() {
    try {
        const { data, error } = await supabase.from("chapters").select("*").order("chapter_number", { ascending: true });
        if (error) throw error;
        if (!data || data.length === 0) {
            if (USE_LOCAL_CACHE_FALLBACK) return getLocal();
            return [];
        }
        const mapped = data.map(mapRow);
        saveLocal(mapped);
        return mapped;
    } catch (e) {
        console.warn("[Book] Supabase fetch gagal, fallback LS:", e?.message);
        if (!USE_LOCAL_CACHE_FALLBACK) return [];
        try { const c = localStorage.getItem(CACHE_KEY); if (c) return JSON.parse(c); } catch {}
        return getLocal();
    }
}
export function getStoredChaptersSync() { return getLocal(); }

export async function saveChapter(newChapter) {
    const owner_id = await getOwnerId();
    const row = toRow(newChapter, owner_id);
    try {
        const { data, error } = await supabase.from("chapters").insert(row).select().single();
        if (error) throw error;
        const mapped = mapRow(data);
        const current = await getStoredChapters().catch(() => getLocal());
        if (!current.find(c => c.id === mapped.id)) current.push(mapped);
        saveLocal(current);
        return current;
    } catch (e) {
        console.warn("[Book] save gagal, fallback LS:", e?.message);
        const chapters = getLocal();
        chapters.push(newChapter);
        saveLocal(chapters);
        return chapters;
    }
}

export async function deleteChapter(chapterId) {
    try {
        const { error } = await supabase.from("chapters").delete().eq("id", chapterId);
        if (error) throw error;
        const filtered = (await getStoredChapters().catch(() => getLocal())).filter(c => c.id !== chapterId);
        const local = getLocal().filter(c => c.id !== chapterId);
        saveLocal(local);
        return local;
    } catch (e) {
        console.warn("[Book] delete gagal, fallback LS:", e?.message);
        let chapters = getLocal();
        chapters = chapters.filter(chap => chap.id !== chapterId);
        saveLocal(chapters);
        return chapters;
    }
}
