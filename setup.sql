-- E-Mail unten zweimal durch die eures gemeinsamen Kontos ersetzen (klein geschrieben).
create table public.soullink (
  id int primary key,
  data jsonb not null,
  version int not null default 1
);
alter table public.soullink enable row level security;
grant select, insert, update on public.soullink to authenticated;
create policy "nur unser konto" on public.soullink for all to authenticated
  using ((auth.jwt() ->> 'email') = 'supabase.knee947@passinbox.com')
  with check ((auth.jwt() ->> 'email') = 'supabase.knee947@passinbox.com');
alter publication supabase_realtime add table public.soullink;
