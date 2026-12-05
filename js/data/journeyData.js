// =========================================
// JOURNEY DATA — Milestone perjalanan (Supabase)
// =========================================
import { supabase } from "../lib/supabaseClient.js";
import { USE_LOCAL_CACHE_FALLBACK } from "../config.js";

export const journeyMilestones = [];

const CUSTOM_MEMORIES_KEY = "aurora_custom_memories";
const DELETED_MILESTONES_KEY = "aurora_deleted_milestones";
const CACHE_KEY = "aurora_cache_journey";

export function getDeletedMilestoneIds() {
    try {
        const stored = localStorage.getItem(DELETED_MILESTONES_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (e) {
        return [];
    }
}

export function getCustomMemories() {
    try {
        const stored = localStorage.getItem(CUSTOM_MEMORIES_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (e) {
        return [];
    }
}

function getLocalJourney() {
    const deletedIds = getDeletedMilestoneIds();
    const activeInitial = journeyMilestones.filter(m => !deletedIds.includes(m.id));
    const customList = getCustomMemories();
    return [...activeInitial, ...customList];
}

function mapRow(row) {
    return {
        id: row.id,
        date: row.date,
        title: row.title,
        subtitle: row.subtitle,
        tag: row.tag,
        icon: row.icon,
        color: row.color,
        image: row.image_url || row.image || null,
        image_url: row.image_url,
        description: row.description,
        is_default: row.is_default,
        created_at: row.created_at,
    };
}

async function getOwnerId() {
    try {
        const { data } = await supabase.auth.getSession();
        return data?.session?.user?.id || null;
    } catch { return null; }
}

export async function getStoredJourneyMilestones() {
    try {
        const { data, error } = await supabase
            .from("journey_milestones")
            .select("*")
            .order("created_at", { ascending: true });

        if (error) throw error;

        if (!data || data.length === 0) {
            console.warn("[Journey] DB kosong, pakai local fallback");
            if (USE_LOCAL_CACHE_FALLBACK) return getLocalJourney();
            return [];
        }

        const mapped = data.map(mapRow);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(mapped)); } catch {}
        return mapped;
    } catch (e) {
        console.warn("[Journey] Supabase fetch gagal, fallback LS:", e?.message || e);
        if (!USE_LOCAL_CACHE_FALLBACK) return [];
        try {
            const cached = localStorage.getItem(CACHE_KEY);
            if (cached) return JSON.parse(cached);
        } catch {}
        return getLocalJourney();
    }
}

export function getStoredJourneyMilestonesSync() {
    return getLocalJourney();
}

export async function createJourneyMilestone(item) {
    const owner_id = await getOwnerId();
    const row = {
        id: item.id,
        date: item.date,
        title: item.title,
        subtitle: item.subtitle || item.tag,
        tag: item.tag,
        icon: item.icon,
        color: item.color,
        image_url: item.image || item.image_url,
        description: item.description || item.story,
        is_default: false,
        owner_id,
    };
    try {
        const { data, error } = await supabase.from("journey_milestones").insert(row).select().single();
        if (error) throw error;
        return mapRow(data);
    } catch (e) {
        console.warn("[Journey] create gagal, fallback LS:", e?.message);
        const list = getCustomMemories();
        list.push(item);
        try { localStorage.setItem(CUSTOM_MEMORIES_KEY, JSON.stringify(list)); } catch {}
        return item;
    }
}

export async function saveCustomJourney(item) {
    return createJourneyMilestone(item);
}

export async function deleteJourneyMilestone(id) {
    try {
        const { error } = await supabase.from("journey_milestones").delete().eq("id", id);
        if (error) throw error;
        return await getStoredJourneyMilestones();
    } catch (e) {
        console.warn("[Journey] delete gagal, fallback LS:", e?.message);
        if (String(id).startsWith("custom_")) {
            const customList = getCustomMemories().filter(m => m.id !== id);
            try { localStorage.setItem(CUSTOM_MEMORIES_KEY, JSON.stringify(customList)); } catch {}
        } else {
            const deletedIds = getDeletedMilestoneIds();
            if (!deletedIds.includes(id)) {
                deletedIds.push(id);
                try { localStorage.setItem(DELETED_MILESTONES_KEY, JSON.stringify(deletedIds)); } catch {}
            }
        }
        return getLocalJourney();
    }
}
