-- Larson Library: schema + security (run this FIRST in the Supabase SQL Editor)

create table public.books (
  id          bigint generated always as identity primary key,
  title       text not null check (length(trim(title)) > 0),
  author      text not null check (length(trim(author)) > 0),
  cover_type  text not null default 'Paperback' check (cover_type in ('Paperback', 'Hardback')),
  notes       text not null default '',
  created_at  timestamptz not null default now()
);

-- Row Level Security: the public (anon) key can only READ.
-- Only a signed-in user (you) can add, edit or delete.
alter table public.books enable row level security;

create policy "Anyone can read books"
  on public.books for select
  to anon, authenticated
  using (true);

create policy "Signed-in user can add books"
  on public.books for insert
  to authenticated
  with check (true);

create policy "Signed-in user can edit books"
  on public.books for update
  to authenticated
  using (true) with check (true);

create policy "Signed-in user can delete books"
  on public.books for delete
  to authenticated
  using (true);

-- Explicit API privileges (newer Supabase projects don't grant these automatically)
grant select on public.books to anon;
grant select, insert, update, delete on public.books to authenticated;
