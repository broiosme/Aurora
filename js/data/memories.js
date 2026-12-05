// =========================================
// MEMORIES DATA — Constellation Stars (Supabase)
// =========================================
import { supabase } from "../lib/supabaseClient.js";
import { USE_LOCAL_CACHE_FALLBACK } from "../config.js";

const LS_KEY = "aurora_constellation_memories";
const CACHE_KEY = "aurora_cache_constellation";

export const initialMemories = [];

export const geminiConnections = [];

function mapRow(row) {
    return {
        id: row.id,
        title: row.title,
        date: row.date,
        starName: row.star_name || null,
        x: row.x,
        y: row.y,
        importance: row.importance || "normal",
        quote: row.quote || "",
        story: row.story || "",
        fallbackColor: row.fallback_color || "#FFE29A",
        image: row.image_url || null,
        image_url: row.image_url,
        created_at: row.created_at,
    };
}
function toRow(memory, owner_id) {
    return {
        id: memory.id,
        title: memory.title,
        date: memory.date,
        star_name: memory.starName || null,
        x: memory.x,
        y: memory.y,
        importance: memory.importance || "normal",
        quote: memory.quote || "",
        story: memory.story || "",
        fallback_color: memory.fallbackColor || "#FFE29A",
        image_url: memory.image || memory.image_url || null,
        owner_id,
    };
}
async function getOwnerId() {
    try {
        const { data } = await supabase.auth.getSession();
        return data?.session?.user?.id || null;
    } catch { return null; }
}
function getLocal() {
    try {
        const stored = localStorage.getItem(LS_KEY);
        if (stored) { const p = JSON.parse(stored); if (Array.isArray(p)) return p; }
    } catch {}
    return [...initialMemories];
}
function saveLocal(memories) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(memories)); localStorage.setItem(CACHE_KEY, JSON.stringify(memories)); } catch {}
}

export async function getAllMemories() {
    try {
        const { data, error } = await supabase.from("memories").select("*").order("created_at", { ascending: true });
        if (error) throw error;
        if (!data || data.length === 0) {
            if (USE_LOCAL_CACHE_FALLBACK) return getLocal();
            return [...initialMemories];
        }
        const mapped = data.map(mapRow);
        saveLocal(mapped);
        return mapped;
    } catch (e) {
        console.warn("[Memories] Supabase fetch gagal, fallback LS:", e?.message);
        if (!USE_LOCAL_CACHE_FALLBACK) return [...initialMemories];
        try { const c = localStorage.getItem(CACHE_KEY); if (c) return JSON.parse(c); } catch {}
        return getLocal();
    }
}
export function getAllMemoriesSync() { return getLocal(); }

export async function addMemory(memory) {
    const owner_id = await getOwnerId();
    const row = toRow(memory, owner_id);
    try {
        const { data, error } = await supabase.from("memories").insert(row).select().single();
        if (error) throw error;
        const mapped = mapRow(data);
        const current = await getAllMemories().catch(() => getLocal());
        const updated = [mapped, ...current.filter(m => m.id !== mapped.id)];
        saveLocal(updated);
        return updated;
    } catch (e) {
        console.warn("[Memories] add gagal, fallback LS:", e?.message);
        const memories = getLocal();
        memories.unshift(memory);
        saveLocal(memories);
        return memories;
    }
}
export async function deleteMemory(memoryId) {
    try {
        const { error } = await supabase.from("memories").delete().eq("id", memoryId);
        if (error) throw error;
        const memories = getLocal().filter(m => m.id !== memoryId);
        saveLocal(memories);
        return memories;
    } catch (e) {
        console.warn("[Memories] delete gagal, fallback LS:", e?.message);
        const memories = getLocal().filter(m => m.id !== memoryId);
        saveLocal(memories);
        return memories;
    }
}
export async function updateMemory(memoryId, patch) {
    try {
        const { error } = await supabase.from("memories").update(patch).eq("id", memoryId);
        if (error) throw error;
        const memories = getLocal();
        const idx = memories.findIndex(m => m.id === memoryId);
        if (idx >= 0) { memories[idx] = { ...memories[idx], ...patch }; saveLocal(memories); }
        return memories;
    } catch (e) {
        console.warn("[Memories] update gagal, fallback LS:", e?.message);
        const memories = getLocal();
        const idx = memories.findIndex(m => m.id === memoryId);
        if (idx >= 0) { memories[idx] = { ...memories[idx], ...patch }; saveLocal(memories); }
        return memories;
    }
}
