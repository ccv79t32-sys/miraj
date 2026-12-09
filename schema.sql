create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  recovery_code text unique not null,
  nickname text default '',
  tasbeeh_total bigint default 0,
  khatma_target int default 1,
  khatma_completed_days jsonb default '[]',
  custom_ramadan_tasks jsonb default '[]',
  city jsonb,
  prayer_offset int default 0,
  created_at timestamptz default now()
);
create table if not exists thabat_challenges (
  id uuid primary key default gen_random_uuid(),
  recovery_code text not null,
  title text not null,
  type text default 'build',
  duration int default 30,
  start_date date not null,
  reminder_time text,
  relapses jsonb default '[]',
  day_notes jsonb default '{}',
  created_at timestamptz default now()
);
create table if not exists feature_suggestions (
  id uuid primary key default gen_random_uuid(),
  recovery_code text,
  content text not null,
  created_at timestamptz default now()
);
create table if not exists app_config (key text primary key, value jsonb);
create table if not exists adhkar (
  id serial primary key,
  category text not null,   -- 'morning' أو 'evening'
  text text not null,
  count int default 1
);

alter table profiles enable row level security;
alter table thabat_challenges enable row level security;
alter table feature_suggestions enable row level security;
alter table app_config enable row level security;
alter table adhkar enable row level security;

-- تنبيه: السياسات التالية مفتوحة لأن التطبيق بلا تسجيل دخول (الهوية = كود الاسترجاع).
create policy "open profiles" on profiles for all using (true) with check (true);
create policy "open thabat" on thabat_challenges for all using (true) with check (true);
create policy "suggest insert" on feature_suggestions for insert with check (true);
create policy "config read" on app_config for select using (true);
create policy "adhkar read" on adhkar for select using (true);

insert into app_config (key, value) values
 ('app_version', '"1.0.0"'),
 ('whatsapp_number', '"963000000000"'),
 ('telegram_username', '"your_username"'),
 ('inspiration_title', '"نفحة اليوم"'),
 ('inspiration_content', '"اللهم بلّغنا رمضان"'),
 ('is_last_ten_days', 'false'),
 ('last_ten_duas', '["اللهم إنك عفوّ تحب العفو فاعف عني"]')
on conflict (key) do nothing;
