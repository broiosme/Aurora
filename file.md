# Plan Migrasi Aurora → Supabase

> Dokumen rencana migrasi semua data Aurora (localStorage) ke Supabase (Postgres + Auth + Storage). Dibuat: 25 Sep 2026

## 1. Ringkasan & Rekomendasi

**Tujuan:** Pindahkan 7 key `localStorage` ke database terpusat agar data sinkron antar device (HP kamu & Mazyyatul), tidak hilang saat clear cache, dan image tidak lagi disimpan sebagai `base64 dataURL` yang membatasi 5MB (`js/sections/addMemory.js:31`).

**Rekomendasi: Opsi B — Single Shared Account (1 akun untuk berdua)**

| Opsi | Keamanan | UX | Effort | Cocok? |
|------|----------|----|--------|--------|
| **A. Public tanpa login** | Buruk — `anon_key` bisa dipakai siapa pun untuk `INSERT/DELETE` | Terbaik | Paling cepat | ❌ Data romantis bisa dirusak random |
| **B. 1 Akun Couple (REKOMENDASI)** | Aman — RLS `auth.uid() = owner_id` | Login 1x lalu auto-remember, password tematik `2804` | +0.5 hari vs A | ✅ Balance aman & simpel |
| **C. 2 Akun + couples table** | Paling aman | Ribet (invite flow) | Over-engineering | ❌ Berlebihan untuk 2 orang |

**Implementasi B minimal:**
- 1 user Supabase Auth: `aurora@couple.local` / password `2804` (sinkron dengan PIN Vault `js/sections/vault.js:14`)
- 6 tabel + 1 bucket storage
- Halaman `login.html` bergaya opening Aurora, sekali login simpan session di `localStorage`, tidak diminta lagi
- Fallback cache LS jika Supabase down

> Jalur cepat: Jika butuh demo <1 hari, bisa mulai B dengan RLS dimatikan (mode dev), aktifkan RLS setelah demo tanpa ubah skema.

---

## 2. Inventaris Data Saat Ini

| Entitas | File Sumber | Key localStorage | Sifat | Field Penting |
|---------|-------------|------------------|-------|---------------|
| Journey Milestones | `js/data/journeyData.js:1` | `aurora_custom_memories` + `aurora_deleted_milestones` | 6 default immutable + custom CRUD | `id (m1/custom_…), date, title, subtitle, tag, icon, color, image (url/dataURL), description` |
| Bucket List | `js/data/bucketListData.js:3` | `aurora_bucket_list_state` | 8 item fixed + map boolean | `id (b1..b8), title, category, icon, description` + `{b1:true}` |
| Playlist | `js/data/playlistData.js:7` | `aurora_playlist_songs_v2` | 5 default + custom, fav toggle | `id, title, artist, spotifyId(22char), color, memory, date, emoji, tag, isFavorite` |
| Book Chapters | `js/data/bookData.js:3` | `aurora_novel_chapters` | 3 default + custom, order `chapterNumber` | `id, chapterNumber, title, author, date, content (text panjang)` |
| Tickets | `js/sections/tickets.js:5` + `js/sections/datePlanner.js:357` | `aurora_date_tickets` | 4 default + manual & planner wizard | `id, category(kencan/jalan/kuliner/bebas), title, location, date, code(COUPON-…), note, theme(rose/purple/cyan/gold), used` |
| Memories Konstelasi | `js/data/memories.js:14` | — (readonly) | 10 bintang + `geminiConnections` | Tidak wajib migrasi, bisa tetap statis |
| Theme Pref | `js/theme-toggle.js:10` | `aurora-theme` | device pref | Tetap di LS, tidak ke DB |

---

## 3. Arsitektur Supabase

### 3.1 Project & Env
- Buat project di supabase.com
- Simpan di `js/config.js` atau `.env`:
  ```
  SUPABASE_URL=https://xxx.supabase.co
  SUPABASE_ANON_KEY=eyJ...
  ```
- `service_role` jangan di-commit

### 3.2 Skema Tabel (SQL)

```sql
-- JOURNEY
create table journey_milestones (
  id text primary key,
  date text,
  title text not null,
  subtitle text,
  tag text,
  icon text,
  color text,
  image_url text, -- ganti dataURL dengan URL Storage
  description text,
  is_default boolean default false,
  owner_id uuid references auth.users(id),
  created_at timestamptz default now()
);

-- BUCKET
create table bucket_items (
  id text primary key, -- b1..b8
  title text, category text, icon text, description text
);
create table bucket_completions (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references bucket_items(id) on delete cascade,
  is_completed boolean default false,
  owner_id uuid references auth.users(id),
  unique(bucket_id, owner_id)
);

-- PLAYLIST
create table songs (
  id text primary key,
  title text not null, artist text not null,
  spotify_id text, color text, memory text,
  date text, emoji text, tag text,
  is_favorite boolean default false,
  owner_id uuid references auth.users(id),
  created_at timestamptz default now()
);

-- BOOK
create table chapters (
  id text primary key,
  chapter_number int not null,
  title text not null, author text, date text,
  content text not null,
  owner_id uuid references auth.users(id),
  created_at timestamptz default now()
);

-- TICKETS
create table tickets (
  id text primary key,
  category text check (category in ('kencan','jalan','kuliner','bebas')),
  title text not null, location text, date text,
  code text unique not null, note text, theme text,
  used boolean default false,
  owner_id uuid references auth.users(id),
  created_at timestamptz default now()
);
```

### 3.3 Storage
- Bucket `aurora-images` (public atau private)
- Upload: `supabase.storage.from('aurora-images').upload(path, file)`
- Simpan `publicUrl` ke `image_url`
- Policy: `authenticated` bisa `INSERT/SELECT`, `public` bisa `SELECT` jika bucket public

### 3.4 RLS & Auth (Opsi B)
```sql
alter table journey_milestones enable row level security;
create policy "owner can do all" on journey_milestones
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
-- ulang untuk songs, chapters, tickets, bucket_completions
-- bucket_items: allow select for authenticated
create policy "authenticated can read bucket_items" on bucket_items
  for select using (auth.role() = 'authenticated');
```

Buat 1 user manual via Dashboard > Authentication > Users > Invite: `aurora@couple.local`

### 3.5 Seed Data
`supabase/seed.sql` berisi INSERT dari `initial*`:
- 6 journey (`journeyMilestones`), `is_default=true`
- 8 bucket_items
- 5 songs
- 3 chapters
- 4 tickets

Jalankan via SQL Editor.

---

## 4. Integrasi Client

### 4.1 Tambah Supabase Client (tanpa bundler)
`js/lib/supabaseClient.js`:
```js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
```
Tambah di `index.html`, `book.html`, `playlist.html`, `tickets.html`:
```html
<script type="importmap">{"imports":{"@supabase/supabase-js":"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"}}</script>
```

`js/lib/auth.js`:
```js
export async function ensureAuth() {
  const { data } = await supabase.auth.getSession()
  if (!data.session) location.href = 'login.html'
}
```

### 4.2 Wrapper Data Layer (Async + Fallback)

Ganti `js/data/*.js` dari sync `localStorage` ke async Supabase. Contoh:

`js/data/journeyData.js`:
- `getStoredJourneyMilestones() => supabase.from('journey_milestones').select().order('created_at')`
- `saveCustomMemory() => supabase.from('journey_milestones').insert(row)`
- `deleteJourneyMilestone() => supabase.from('journey_milestones').delete().eq('id', id)`
- Hapus logic `aurora_deleted_milestones` (delete row langsung)

`js/data/bucketListData.js`:
- `getStoredBucketListState() => select from bucket_completions`
- `saveBucketListState() => upsert`

`js/data/playlistData.js`: `getAllSongs`, `addCustomSong`, `deleteSong`, `toggleFavorite` → `select/insert/delete/update`

`js/data/bookData.js`: `getStoredChapters`, `saveChapter`, `deleteChapter` → sama

`js/sections/tickets.js` & `js/sections/datePlanner.js`: `getStoredTickets`, `saveTickets`, `saveNewTicketToCollection` → `tickets` table

`js/sections/addMemory.js:31`: `FileReader dataURL` → `supabase.storage.from('aurora-images').upload()` → dapat URL → insert

**Dampak file:**
- `js/sections/journey.js:7`, `js/playlistApp.js:23`, `js/bookApp.js:15`, `js/sections/tickets.js:95` → ubah `DOMContentLoaded` jadi `async/await`, tambah loading skeleton & toast error
- `js/app.js`, `js/bookApp.js`, `js/playlistApp.js`, `js/ticketsApp.js` → `await ensureAuth()` di awal

**Hybrid Fallback:**
```js
try {
  const { data, error } = await supabase.from('songs').select()
  if (error) throw error
  localStorage.setItem('cache_songs', JSON.stringify(data))
  return data
} catch(e) {
  return JSON.parse(localStorage.getItem('cache_songs') || '[]')
}
```

### 4.3 Realtime (Opsional)
Jika ingin sinkron langsung tanpa refresh:
```js
supabase.channel('songs').on('postgres_changes', {event:'*', schema:'public', table:'songs'}, payload => {
  // re-render list
}).subscribe()
```

---

## 5. Migrasi Data Lama (LS → DB)

`js/migrateLocalToSupabase.js` (jalan sekali saat pertama load setelah deploy):

1. Cek `localStorage.getItem('aurora_custom_memories')` → jika ada, `supabase.from('journey_milestones').insert(customList.map(m => ({...m, image_url: m.image, owner_id})))`
2. `aurora_playlist_songs_v2` → insert ke `songs`
3. `aurora_novel_chapters` → insert ke `chapters`
4. `aurora_date_tickets` → insert ke `tickets`
5. `aurora_bucket_list_state` → insert ke `bucket_completions`
6. Setelah sukses, `localStorage.removeItem()` atau rename jadi `migrated_…` sebagai backup

---

## 6. Halaman Login (Opsi B)

`login.html` minimal, gaya `opening.css`:
- Input password `2804` (atau email+password hidden)
- `supabase.auth.signInWithPassword({email, password})`
- Simpan session otomatis via `supabase.auth` (persist di LS)
- Redirect ke `index.html`

---

## 7. Phase Eksekusi

| Phase | Durasi | Tugas | Output |
|-------|--------|-------|--------|
| **0. Setup** | 0.5 hari | Buat project, jalankan SQL schema + seed, buat bucket, buat user, buat `supabaseClient.js`, test `select` | DB ready |
| **1. Read Path** | 1 hari | Ganti semua `get*` jadi `select`, UI tampil dari DB, fallback LS | Read dari Supabase berhasil |
| **2. Write Path** | 1 hari | Ganti `save/delete/toggle` jadi `insert/update/delete`, handle Storage upload, loading/toast | CRUD penuh |
| **3. Polish** | 0.5 hari | Migrasi LS→DB, realtime (opsional), login page, env, hapus kode LS lama, docs | Siap deploy |

**Total MVP:** ~3 hari (B), ~2.5 hari jika mulai RLS off (mode dev).

---

## 8. Risiko & Mitigasi

- **Quota Storage 1GB (free)** → cukup untuk ratusan foto; mitigasi: resize di client sebelum upload (max 800px, jpeg 0.7)
- **Async rewrite** → semua caller harus `await`; mitigasi: buat wrapper yang tetap return Promise dan tambah `try/catch` + fallback
- **RLS salah** → data tidak muncul; mitigasi: test dengan `supabase.from().select()` di console, cek `auth.uid()`
- **Offline** → mitigasi fallback cache LS

---

## 9. Checklist Deploy

- [ ] Project Supabase dibuat
- [ ] SQL schema + seed dijalankan
- [ ] Bucket `aurora-images` dibuat
- [ ] User `aurora@couple.local` dibuat
- [ ] `SUPABASE_URL` & `ANON_KEY` di `js/config.js`
- [ ] `login.html` berfungsi
- [ ] Test di 2 device (HP & laptop) sinkron

---

## 10. Keputusan Final

**Disetujui:** Opsi B — Single Shared Account. Next step menunggu konfirmasi untuk mulai Phase 0.
