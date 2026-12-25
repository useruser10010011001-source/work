create table posts (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('job','worker')),
  title text not null check (char_length(title) between 1 and 80),
  trade text not null check (char_length(trade) <= 40),
  district text not null check (char_length(district) between 1 and 50),
  phone text not null check (phone ~ '^0[567][0-9]{8}$'),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'pending' check (status in ('pending','approved')),
  created_at timestamptz not null default now()
);
create table reports (
  id bigint generated always as identity primary key,
  post_id bigint not null references posts(id) on delete cascade,
  reason text not null check (char_length(reason) <= 300),
  created_at timestamptz not null default now()
);
create table banned (phone text primary key);
create table admins (user_id uuid primary key);

create function is_admin() returns boolean language sql security definer set search_path = public
as $$ select exists (select 1 from admins where user_id = auth.uid()) $$;
create function is_banned(p text) returns boolean language sql security definer set search_path = public
as $$ select exists (select 1 from banned where phone = p) $$;

alter table posts enable row level security;
alter table reports enable row level security;
alter table banned enable row level security;
alter table admins enable row level security;

create policy read_posts on posts for select using (status = 'approved' or is_admin());
create policy add_posts on posts for insert with check (status = 'pending' and not is_banned(phone));
create policy edit_posts on posts for update using (is_admin()) with check (is_admin());
create policy del_posts on posts for delete using (is_admin());
create policy add_reports on reports for insert with check (true);
create policy read_reports on reports for select using (is_admin());
create policy admin_banned on banned for all using (is_admin()) with check (is_admin());

grant select, insert on posts to anon;
grant insert on reports to anon;
grant select, insert, update, delete on posts, reports, banned to authenticated;
