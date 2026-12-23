create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'StreamTube Creator',
  channel_name text unique,
  avatar_url text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.videos (
  id text primary key,
  owner_id uuid references public.profiles(id) on delete set null,
  title text not null,
  description text not null default '',
  channel_name text not null,
  channel_avatar text,
  thumbnail_url text,
  video_url text,
  category text not null default 'Lifestyle',
  visibility text not null default 'public' check (visibility in ('public','unlisted','private')),
  created_at timestamptz not null default now()
);
create index videos_public_created_idx on public.videos (created_at desc) where visibility='public';

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id text not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index comments_video_created_idx on public.comments(video_id,created_at desc);

create table public.video_reactions (
  video_id text not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('like','dislike')),
  created_at timestamptz not null default now(),
  primary key(video_id,user_id)
);

create table public.subscriptions (
  channel_id uuid not null references public.profiles(id) on delete cascade,
  subscriber_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(channel_id,subscriber_id),
  check(channel_id <> subscriber_id)
);

create table public.watch_history (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id text not null references public.videos(id) on delete cascade,
  last_watched_at timestamptz not null default now(),
  primary key(user_id,video_id)
);
create index watch_history_recent_idx on public.watch_history(user_id,last_watched_at desc);

create table public.watch_later (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id text not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,video_id)
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,display_name,channel_name,avatar_url)
  values(new.id,coalesce(new.raw_user_meta_data->>'display_name','StreamTube Creator'),coalesce(new.raw_user_meta_data->>'display_name','StreamTube Creator') || '-' || substr(new.id::text,1,6),new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.comments enable row level security;
alter table public.video_reactions enable row level security;
alter table public.subscriptions enable row level security;
alter table public.watch_history enable row level security;
alter table public.watch_later enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Users create their own profile" on public.profiles for insert to authenticated with check (id=auth.uid());
create policy "Users update their own profile" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
create policy "Public can read public videos" on public.videos for select using (visibility='public' or owner_id=auth.uid());
create policy "Signed in creators insert videos" on public.videos for insert to authenticated with check (owner_id=auth.uid());
create policy "Creators update own videos" on public.videos for update to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create policy "Creators delete own videos" on public.videos for delete to authenticated using (owner_id=auth.uid());
create policy "Comments are publicly readable" on public.comments for select using (true);
create policy "Signed in users comment as themselves" on public.comments for insert to authenticated with check (user_id=auth.uid());
create policy "Users delete own comments" on public.comments for delete to authenticated using (user_id=auth.uid());
create policy "Reactions are publicly readable" on public.video_reactions for select using (true);
create policy "Users manage own reactions" on public.video_reactions for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "Subscriptions are publicly readable" on public.subscriptions for select using (true);
create policy "Users manage own subscriptions" on public.subscriptions for all to authenticated using (subscriber_id=auth.uid()) with check (subscriber_id=auth.uid());
create policy "Users read own history" on public.watch_history for select to authenticated using (user_id=auth.uid());
create policy "Users manage own history" on public.watch_history for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "Users read own watch later" on public.watch_later for select to authenticated using (user_id=auth.uid());
create policy "Users manage own watch later" on public.watch_later for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

insert into public.videos(id,title,description,channel_name,channel_avatar,thumbnail_url,video_url,category) values
('v1','I spent 7 days in Japan’s most peaceful mountain town','Come along for a week in the Japanese Alps.','Maya & The World','https://i.pravatar.cc/80?img=47','https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Travel'),
('v2','The little details that make a home feel like you','Thoughtful ways to bring warmth, texture, and personality into a room.','Studio McGee','https://i.pravatar.cc/80?img=44','https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Design'),
('v3','I built my dream desk setup (2025 tour)','A closer look at my everyday creative setup.','Marques Brownlee','https://i.pravatar.cc/80?img=12','https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Technology'),
('v4','Soft morning jazz — music for slow weekends','A mellow set for a slow start and a cup of something good.','The Jazz Room','https://i.pravatar.cc/80?img=5','https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Music'),
('v5','A chef’s guide to the perfect Sunday pasta','A simple Sunday pasta, made from scratch.','Alex’s Kitchen','https://i.pravatar.cc/80?img=60','https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Food'),
('v6','A quiet reset: making space for what matters','A quiet week of clearing space and finding a thoughtful rhythm.','Nathaniel Drew','https://i.pravatar.cc/80?img=53','https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Lifestyle'),
('v7','How I capture cinematic shots on a tiny camera','Settings, movement, and light choices behind a cinematic shot.','Peter McKinnon','https://i.pravatar.cc/80?img=14','https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Travel'),
('v8','Building a tiny cabin in the woods, from start to finish','Follow the full build of a small woodland cabin.','Wildwood','https://i.pravatar.cc/80?img=68','https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Lifestyle'),
('v9','Why the best ideas happen when you slow down','Making room for curiosity and finding better ideas.','The Futur','https://i.pravatar.cc/80?img=11','https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Design'),
('v10','My favorite albums of the year (so far)','Records that have stayed in rotation this year.','Needle Drop','https://i.pravatar.cc/80?img=33','https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Music'),
('v11','The ultimate crispy breakfast sandwich','Crispy edges, a soft egg, and a quick sauce.','Binging with Babish','https://i.pravatar.cc/80?img=59','https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Food'),
('v12','What I learned from 100 days of running','Routines, surprises, and lessons after one hundred days.','Yes Theory','https://i.pravatar.cc/80?img=8','https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1000&q=85','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4','Lifestyle')
on conflict(id) do nothing;

grant select on public.profiles, public.videos, public.comments, public.video_reactions, public.subscriptions to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.videos to authenticated;
grant insert, delete on public.comments to authenticated;
grant insert, update, delete on public.video_reactions to authenticated;
grant insert, delete on public.subscriptions to authenticated;
grant select, insert, update, delete on public.watch_history, public.watch_later to authenticated;
