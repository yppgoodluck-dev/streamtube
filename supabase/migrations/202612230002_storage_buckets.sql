-- StreamTube public media buckets. File paths must start with the uploader's auth user id.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values
  ('videos','videos',true,2147483648,array['video/mp4','video/webm','video/quicktime','video/x-matroska']),
  ('thumbnails','thumbnails',true,10485760,array['image/jpeg','image/png','image/webp']),
  ('avatars','avatars',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

-- Public buckets allow everyone to load media by public URL.
drop policy if exists "StreamTube media is publicly viewable" on storage.objects;
create policy "StreamTube media is publicly viewable"
on storage.objects for select to anon,authenticated
using (bucket_id in ('videos','thumbnails','avatars'));

-- Authenticated uploads are scoped to a first path segment equal to auth.uid().
drop policy if exists "Users upload StreamTube media to own folder" on storage.objects;
create policy "Users upload StreamTube media to own folder"
on storage.objects for insert to authenticated
with check (bucket_id in ('videos','thumbnails','avatars') and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "Users update own StreamTube media" on storage.objects;
create policy "Users update own StreamTube media"
on storage.objects for update to authenticated
using (bucket_id in ('videos','thumbnails','avatars') and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id in ('videos','thumbnails','avatars') and (storage.foldername(name))[1]=auth.uid()::text);

drop policy if exists "Users delete own StreamTube media" on storage.objects;
create policy "Users delete own StreamTube media"
on storage.objects for delete to authenticated
using (bucket_id in ('videos','thumbnails','avatars') and (storage.foldername(name))[1]=auth.uid()::text);
