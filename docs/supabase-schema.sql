-- Tabel profil Virtual Office 3D (Supabase)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text, jabatan text default 'Karyawan',
  role text default 'Karyawan' check (role in ('Admin','Manager','Karyawan','Tamu')),
  avatar jsonb default '{"skin":"#f2c29b","hair":"#222222","shirt":"#2563eb","accessory":"none"}',
  graphics text default 'High', last_room text default 'Lobi',
  photo text, status text default 'Online', claude_linked boolean default false,
  created_at timestamptz default now()
);
create table if not exists public.ai_chat_history (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  role text check (role in ('user','assistant')), text text, created_at timestamptz default now()
);
alter table public.profiles enable row level security;
alter table public.ai_chat_history enable row level security;
create policy "profil sendiri" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "riwayat AI sendiri" on public.ai_chat_history for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
