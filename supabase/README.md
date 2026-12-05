# Supabase Setup — Aurora

## 1. Jalankan Schema
Buka https://supabase.com/dashboard/project/xsusgbpofarfdofeewkp/sql/new
- Copy isi `supabase/schema.sql` → Run
- Pastikan tidak ada error

## 2. Buat Storage Bucket
Dashboard > Storage > New Bucket
- Name: `aurora-images`
- Public: **ON** (atau private + policy)
- Jika public, skip storage RLS

Jika bucket private, jalankan policy:
```sql
create policy "auth can upload aurora-images" on storage.objects
  for insert with check (bucket_id='aurora-images' and auth.role()='authenticated');
create policy "auth can read aurora-images" on storage.objects
  for select using (bucket_id='aurora-images');
create policy "auth can delete aurora-images" on storage.objects
  for delete using (bucket_id='aurora-images' and auth.role()='authenticated');
```

## 3. Buat User Couple
Dashboard > Authentication > Users > Add User
- Email: `aurora@couple.local`
- Password: `020509`
- Auto Confirm: ON

Copy `UUID` user tersebut.

## 4. Jalankan Seed
Buka SQL Editor lagi:
- Copy isi `supabase/seed.sql` → Run
- Lalu jalankan blok `UPDATE OWNER_ID` di bawah seed (uncomment & ganti UUID)

Atau jalankan manual:
```sql
select id from auth.users where email='aurora@couple.local';
-- copy uuid, lalu:
update journey_milestones set owner_id='UUID' where owner_id is null;
update songs set owner_id='UUID' where owner_id is null;
update chapters set owner_id='UUID' where owner_id is null;
update tickets set owner_id='UUID' where owner_id is null;
```

## 5. Test Koneksi
Buka console browser di `login.html`:
```js
import { supabase } from './js/lib/supabaseClient.js'
const { data } = await supabase.from('songs').select()
console.log(data)
```

## 6. Disable RLS untuk Dev (opsional)
Jika ingin test tanpa login:
```sql
alter table journey_milestones disable row level security;
alter table songs disable row level security;
alter table chapters disable row level security;
alter table tickets disable row level security;
alter table bucket_completions disable row level security;
```
**Jangan lupa enable lagi sebelum production!**
