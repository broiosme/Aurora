# Supabase Setup — Langkah Wajib Setelah Kode

Koneksi ke `https://xsusgbpofarfdofeewkp.supabase.co` sudah terhubung, tapi **2 langkah manual wajib** di Dashboard agar data muncul (karena anon key tidak bisa buat user/tabel via code).

## 1. Jalankan Schema (buat tabel + RLS)

Buka: https://supabase.com/dashboard/project/xsusgbpofarfdofeewkp/sql/new

1. Copy **seluruh isi** `supabase/schema.sql` → Paste → **Run**
2. Harus muncul `Success. No rows returned` — jika error `already exists` abaikan, berarti tabel sudah ada (cek via `SELECT * FROM journey_milestones LIMIT 1` sudah return `200 []` tadi artinya tabel sudah ada)

## 2. Buat Storage Bucket

Dashboard → Storage → New Bucket

- Name: `aurora-images`
- Public: **ON** (toggle Public)
- Create

Jika Public OFF, tambahkan policy di SQL Editor:
```sql
create policy "auth can upload aurora-images" on storage.objects for insert with check (bucket_id='aurora-images' and auth.role()='authenticated');
create policy "auth can read aurora-images" on storage.objects for select using (bucket_id='aurora-images');
create policy "auth can delete aurora-images" on storage.objects for delete using (bucket_id='aurora-images' and auth.role()='authenticated');
```

## 3. Buat User Couple

Dashboard → Authentication → Users → Add User → Create new user

- Email: `aurora@couple.local`
- Password: `020509`
- Auto Confirm: **ON** (centang)
- Create

**Copy UUID** user tersebut (klik user → copy ID). Contoh: `a1b2c3d4-...`

## 4. Jalankan Seed

Buka SQL Editor lagi:

1. Copy **seluruh isi** `supabase/seed.sql` → Run
2. Lalu jalankan **blok UPDATE OWNER_ID** di bagian bawah seed (uncomment):

```sql
select id from auth.users where email='aurora@couple.local';
-- copy uuid, lalu:
do $$
declare uid uuid;
begin
  select id into uid from auth.users where email='aurora@couple.local';
  if uid is not null then
    update journey_milestones set owner_id = uid where owner_id is null;
    update songs set owner_id = uid where owner_id is null;
    update chapters set owner_id = uid where owner_id is null;
    update tickets set owner_id = uid where owner_id is null;
  end if;
end $$;
```

Verifikasi:
```sql
select count(*) from journey_milestones; -- harus 6
select count(*) from songs; -- harus 5
select count(*) from chapters; -- harus 3
select count(*) from tickets; -- harus 4
select count(*) from bucket_items; -- harus 8
```

## 5. Test Login

1. Buka `login.html` via Live Server (atau `npx serve .`)
2. Email sudah terisi `aurora@couple.local`, password `020509` → Buka Aurora
3. Harus redirect ke `index.html` dan data journey/playlist/book/tickets muncul dari Supabase (cek Network → `rest/v1/journey_milestones` status 200 dengan data)

**Test via curl (opsional):**
```bash
curl -X POST "https://xsusgbpofarfdofeewkp.supabase.co/auth/v1/token?grant_type=password" \
  -H "apikey: <anon_key>" -H "Content-Type: application/json" \
  -d '{"email":"aurora@couple.local","password":"020509"}'
# harus return access_token
```

## 6. Fallback Jika Belum Seed

Kode sudah ada fallback: jika Supabase kosong / RLS belum, aplikasi otomatis pakai data lokal (`localStorage` / `initial*`) jadi site tetap jalan. Begitu seed berhasil, refresh akan ambil dari DB.

## 7. Migrasi Data Lama (jika sudah ada data di HP lama)

Jika di HP/laptop lama sudah ada kenangan custom di `localStorage`, setelah login, kode `js/lib/migrateLocalToSupabase.js` akan otomatis migrasi `aurora_custom_memories` dkk ke Supabase sekali jalan. Cek console: `[Migrate] Selesai, total: ...`

Untuk reset migrasi (test ulang):
```js
localStorage.removeItem('aurora_migrated_to_supabase_v1')
```

---

## Checklist Cepat

- [ ] `supabase/schema.sql` sudah di-Run
- [ ] Bucket `aurora-images` Public ON
- [ ] User `aurora@couple.local` / `020509` dibuat & UUID dicopy
- [ ] `supabase/seed.sql` + UPDATE owner_id sudah di-Run
- [ ] `login.html` bisa login dan redirect
- [ ] `index.html` → Journey muncul 6 milestone
- [ ] `playlist.html` → 5 lagu muncul
- [ ] `book.html` → 3 bab muncul
- [ ] `tickets.html` → 4 tiket + planner bisa buat tiket baru

Jika semua checklist hijau, migrasi selesai! 🎉
