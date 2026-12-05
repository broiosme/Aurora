-- =========================================
-- FIX OWNER_ID — Jalankan SEKALI setelah user dibuat
-- Copy-paste seluruh file ini ke SQL Editor → Run
-- Tidak perlu ganti UUID manual, otomatis cari user aurora@couple.local
-- =========================================

-- 1. Cek UUID user (untuk verifikasi)
select id as user_id, email from auth.users where email='aurora@couple.local';

-- 2. Update semua data yang masih owner_id = NULL jadi milik user tersebut
do $$
declare uid uuid;
begin
  select id into uid from auth.users where email='aurora@couple.local' limit 1;
  
  if uid is null then
    raise exception 'User aurora@couple.local belum dibuat! Buat dulu di Authentication > Users';
  end if;

  update journey_milestones set owner_id = uid where owner_id is null;
  update songs set owner_id = uid where owner_id is null;
  update chapters set owner_id = uid where owner_id is null;
  update tickets set owner_id = uid where owner_id is null;

  raise notice 'Sukses! Owner_id di-set ke %', uid;
end $$;

-- 3. Verifikasi — harusnya semua count > 0 dan owner_id tidak null
select 'journey_milestones' as tabel, count(*) as total, count(owner_id) as dengan_owner from journey_milestones
union all
select 'songs', count(*), count(owner_id) from songs
union all
select 'chapters', count(*), count(owner_id) from chapters
union all
select 'tickets', count(*), count(owner_id) from tickets
union all
select 'bucket_items', count(*), count(*) from bucket_items;
