// =========================================
// TICKETS STORE — Supabase wrapper
// =========================================
import { supabase } from "../lib/supabaseClient.js";
import { USE_LOCAL_CACHE_FALLBACK } from "../config.js";

const LS_KEY = "aurora_date_tickets";
const CACHE_KEY = "aurora_cache_tickets";

export const DEFAULT_TICKETS = [];

function mapRow(row) {
    return {
        id: row.id,
        category: row.category,
        title: row.title,
        location: row.location,
        date: row.date,
        code: row.code,
        note: row.note,
        theme: row.theme,
        used: !!row.used,
        created_at: row.created_at,
    };
}
function toRow(t, owner_id) {
    return {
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
    };
}
async function getOwnerId() {
    try { const { data } = await supabase.auth.getSession(); return data?.session?.user?.id || null; } catch { return null; }
}
function getLocal() {
    try {
        const data = localStorage.getItem(LS_KEY);
        if (data) return JSON.parse(data);
    } catch {}
    return [...DEFAULT_TICKETS];
}
function saveLocal(tickets) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(tickets)); localStorage.setItem(CACHE_KEY, JSON.stringify(tickets)); } catch {}
}

export async function getAllTickets() {
    try {
        const { data, error } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
        if (error) throw error;
        if (!data || data.length === 0) {
            if (USE_LOCAL_CACHE_FALLBACK) return getLocal();
            return [];
        }
        const mapped = data.map(mapRow);
        saveLocal(mapped);
        return mapped;
    } catch (e) {
        console.warn("[Tickets] fetch gagal, fallback LS:", e?.message);
        if (!USE_LOCAL_CACHE_FALLBACK) return [];
        try { const c = localStorage.getItem(CACHE_KEY); if (c) return JSON.parse(c); } catch {}
        return getLocal();
    }
}
export function getAllTicketsSync() { return getLocal(); }

export async function addTicket(ticket) {
    const owner_id = await getOwnerId();
    const row = toRow(ticket, owner_id);
    try {
        const { data, error } = await supabase.from("tickets").insert(row).select().single();
        if (error) throw error;
        const mapped = mapRow(data);
        const current = await getAllTickets().catch(() => getLocal());
        const updated = [mapped, ...current.filter(t => t.id !== mapped.id)];
        saveLocal(updated);
        return updated;
    } catch (e) {
        console.warn("[Tickets] add gagal, fallback LS:", e?.message);
        const tickets = getLocal();
        tickets.unshift(ticket);
        saveLocal(tickets);
        return tickets;
    }
}

export async function deleteTicket(id) {
    try {
        const { error } = await supabase.from("tickets").delete().eq("id", id);
        if (error) throw error;
        const local = getLocal().filter(t => t.id !== id);
        saveLocal(local);
        return local;
    } catch (e) {
        console.warn("[Tickets] delete gagal, fallback LS:", e?.message);
        const tickets = getLocal().filter(t => t.id !== id);
        saveLocal(tickets);
        return tickets;
    }
}

export async function toggleTicketUsed(id) {
    try {
        const { data: existing, error: fetchErr } = await supabase.from("tickets").select("used").eq("id", id).single();
        if (fetchErr) throw fetchErr;
        const newVal = !existing.used;
        const { error } = await supabase.from("tickets").update({ used: newVal }).eq("id", id);
        if (error) throw error;
        const local = getLocal();
        const t = local.find(x => x.id === id);
        if (t) t.used = newVal;
        saveLocal(local);
        return newVal;
    } catch (e) {
        console.warn("[Tickets] toggle gagal, fallback LS:", e?.message);
        const tickets = getLocal();
        const t = tickets.find(x => x.id === id);
        if (t) t.used = !t.used;
        saveLocal(tickets);
        return t ? t.used : false;
    }
}

export async function updateTicket(id, patch) {
    try {
        const { error } = await supabase.from("tickets").update(patch).eq("id", id);
        if (error) throw error;
        const local = getLocal();
        const t = local.find(x => x.id === id);
        if (t) Object.assign(t, patch);
        saveLocal(local);
        return local;
    } catch (e) {
        console.warn("[Tickets] update gagal, fallback LS:", e?.message);
        const local = getLocal();
        const t = local.find(x => x.id === id);
        if (t) Object.assign(t, patch);
        saveLocal(local);
        return local;
    }
}
