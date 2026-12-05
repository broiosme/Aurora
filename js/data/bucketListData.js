import { supabase } from "../lib/supabaseClient.js";
import { USE_LOCAL_CACHE_FALLBACK } from "../config.js";

const STORAGE_KEY = "aurora_bucket_list_state";
const CACHE_KEY = "aurora_cache_bucket";

export const initialBucketList = [];

export function getStoredBucketListState() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch (e) {
        return {};
    }
}
export function saveBucketListState(state) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        localStorage.setItem(CACHE_KEY, JSON.stringify(state));
    } catch (e) {
        console.warn("Unable to save bucket list state", e);
    }
}

async function getOwnerId() {
    try {
        const { data } = await supabase.auth.getSession();
        return data?.session?.user?.id || null;
    } catch { return null; }
}

export async function getStoredBucketListStateAsync() {
    try {
        const owner_id = await getOwnerId();
        if (!owner_id) throw new Error("No session");

        const { data, error } = await supabase
            .from("bucket_completions")
            .select("bucket_id, is_completed")
            .eq("owner_id", owner_id);

        if (error) throw error;

        const map = {};
        (data || []).forEach(row => {
            if (row.is_completed) map[row.bucket_id] = true;
        });
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(map)); } catch {}
        return map;
    } catch (e) {
        console.warn("[Bucket] Supabase fetch gagal, fallback LS:", e?.message);
        if (!USE_LOCAL_CACHE_FALLBACK) return {};
        try {
            const cached = localStorage.getItem(CACHE_KEY);
            if (cached) return JSON.parse(cached);
        } catch {}
        return getStoredBucketListState();
    }
}

export async function saveBucketListStateAsync(bucketId, isCompleted) {
    const owner_id = await getOwnerId();
    const current = getStoredBucketListState();
    current[bucketId] = isCompleted;
    if (!isCompleted) delete current[bucketId];
    saveBucketListState(current);

    if (!owner_id) {
        console.warn("[Bucket] No owner_id, hanya simpan LS");
        return current;
    }
    try {
        if (isCompleted) {
            const { error } = await supabase.from("bucket_completions").upsert(
                { bucket_id: bucketId, is_completed: true, owner_id },
                { onConflict: "bucket_id,owner_id" }
            );
            if (error) throw error;
        } else {
            const { error } = await supabase.from("bucket_completions").delete()
                .eq("bucket_id", bucketId).eq("owner_id", owner_id);
            if (error) throw error;
        }
    } catch (e) {
        console.warn("[Bucket] Supabase save gagal:", e?.message);
    }
    return current;
}

export async function getBucketState() {
    return getStoredBucketListStateAsync();
}
