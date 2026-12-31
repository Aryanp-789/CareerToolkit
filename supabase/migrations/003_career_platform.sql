begin;

alter table public.profiles alter column role set default 'user';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'candidate', 'consultant', 'admin'));

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if not public.can_manage_profile_role() then
      new.role := 'user';
    end if;
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'Changing profile id is not allowed';
  end if;

  if new.role is distinct from old.role and not public.can_manage_profile_role() then
    raise exception 'Changing profile role is not allowed';
  end if;

  return new;
end;
$$;

create table if not exists public.ebook_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at timestamptz not null default now()
);

alter table public.ebooks
  add column if not exists category_id uuid references public.ebook_categories(id) on delete set null,
  add column if not exists cover_path text,
  add column if not exists access_level text not null default 'free',
  add column if not exists updated_at timestamptz not null default now();

update public.ebooks
set access_level = 'restricted'
where price_paise > 0 and access_level = 'free';

alter table public.ebooks drop constraint if exists ebooks_access_level_check;
alter table public.ebooks
  add constraint ebooks_access_level_check
  check (access_level in ('free', 'restricted'));
alter table public.ebooks drop constraint if exists ebooks_restricted_price_check;
alter table public.ebooks
  add constraint ebooks_restricted_price_check
  check (access_level <> 'restricted' or price_paise > 0);

alter table public.ebook_orders
  add column if not exists amount_paise integer not null default 0,
  add column if not exists currency text not null default 'INR',
  add column if not exists provider_order_id text,
  add column if not exists provider_payment_id text,
  add column if not exists paid_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

update public.ebook_orders as orders
set amount_paise = ebooks.price_paise
from public.ebooks
where orders.ebook_id = ebooks.id
  and orders.amount_paise = 0;

alter table public.ebook_orders
  add constraint ebook_orders_amount_nonnegative check (amount_paise >= 0);
alter table public.ebook_orders
  add constraint ebook_orders_currency_inr check (currency = 'INR');

create unique index if not exists ebook_orders_provider_order_id_uidx
  on public.ebook_orders(provider_order_id)
  where provider_order_id is not null;
create unique index if not exists ebook_orders_provider_payment_id_uidx
  on public.ebook_orders(provider_payment_id)
  where provider_payment_id is not null;
create index if not exists ebooks_published_category_idx
  on public.ebooks(category_id, published);
create index if not exists ebook_orders_user_ebook_status_idx
  on public.ebook_orders(user_id, ebook_id, status);

create table if not exists public.razorpay_webhook_events (
  event_id text primary key,
  event_type text not null,
  received_at timestamptz not null default now()
);

alter table public.ebook_categories enable row level security;
alter table public.razorpay_webhook_events enable row level security;

drop policy if exists "profiles admins read all" on public.profiles;
create policy "profiles admins read all"
  on public.profiles
  for select
  to authenticated
  using (public.current_profile_role() = 'admin');

drop policy if exists "ebook categories readable" on public.ebook_categories;
create policy "ebook categories readable"
  on public.ebook_categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admin manage ebook categories" on public.ebook_categories;
create policy "admin manage ebook categories"
  on public.ebook_categories
  for all
  to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

drop policy if exists "admin manage ebooks" on public.ebooks;
create policy "admin manage ebooks"
  on public.ebooks
  for all
  to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

drop policy if exists "admin read all ebook orders" on public.ebook_orders;
create policy "admin read all ebook orders"
  on public.ebook_orders
  for select
  to authenticated
  using (public.current_profile_role() = 'admin');

revoke insert, update, delete on public.ebook_orders from anon, authenticated;
revoke all on public.razorpay_webhook_events from anon, authenticated;
grant select on public.ebook_categories to anon, authenticated;
grant insert, update, delete on public.ebook_categories, public.ebooks to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ebook-files', 'ebook-files', false, 26214400, array['application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ebook-covers', 'ebook-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "ebook files readable by entitled users" on storage.objects;
create policy "ebook files readable by entitled users"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'ebook-files'
    and (
      public.current_profile_role() = 'admin'
      or exists (
        select 1
        from public.ebooks
        where ebooks.file_path = storage.objects.name
          and ebooks.published
          and (
            ebooks.access_level = 'free'
            or exists (
              select 1
              from public.ebook_orders
              where ebook_orders.ebook_id = ebooks.id
                and ebook_orders.user_id = auth.uid()
                and ebook_orders.status = 'paid'
            )
          )
      )
    )
  );

drop policy if exists "admins upload ebook files" on storage.objects;
create policy "admins upload ebook files"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'ebook-files' and public.current_profile_role() = 'admin');

drop policy if exists "admins update ebook files" on storage.objects;
create policy "admins update ebook files"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'ebook-files' and public.current_profile_role() = 'admin')
  with check (bucket_id = 'ebook-files' and public.current_profile_role() = 'admin');

drop policy if exists "admins delete ebook files" on storage.objects;
create policy "admins delete ebook files"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'ebook-files' and public.current_profile_role() = 'admin');

drop policy if exists "ebook covers are public" on storage.objects;
create policy "ebook covers are public"
  on storage.objects
  for select
  to public
  using (bucket_id = 'ebook-covers');

drop policy if exists "admins upload ebook covers" on storage.objects;
create policy "admins upload ebook covers"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'ebook-covers' and public.current_profile_role() = 'admin');

drop policy if exists "admins update ebook covers" on storage.objects;
create policy "admins update ebook covers"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'ebook-covers' and public.current_profile_role() = 'admin')
  with check (bucket_id = 'ebook-covers' and public.current_profile_role() = 'admin');

drop policy if exists "admins delete ebook covers" on storage.objects;
create policy "admins delete ebook covers"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'ebook-covers' and public.current_profile_role() = 'admin');

create or replace function public.confirm_ebook_order_payment(
  p_provider_order_id text,
  p_provider_payment_id text,
  p_amount_paise integer,
  p_currency text,
  p_event_id text default null,
  p_event_type text default 'client.verify'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  order_row public.ebook_orders%rowtype;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'Not authorized';
  end if;

  if p_event_id is not null then
    insert into public.razorpay_webhook_events (event_id, event_type)
    values (p_event_id, p_event_type)
    on conflict (event_id) do nothing;
    if not found then
      return null;
    end if;
  end if;

  select *
  into order_row
  from public.ebook_orders
  where provider_order_id = p_provider_order_id
  for update;

  if not found then
    raise exception 'Ebook order not found';
  end if;

  if order_row.amount_paise <> p_amount_paise
    or p_currency is distinct from order_row.currency then
    raise exception 'Payment amount or currency mismatch';
  end if;

  if order_row.status = 'paid' then
    if order_row.provider_payment_id is distinct from p_provider_payment_id then
      raise exception 'Ebook order already paid with a different payment';
    end if;
    return order_row.id;
  end if;

  if order_row.status not in ('pending', 'failed') then
    raise exception 'Ebook order cannot be paid in its current state';
  end if;

  update public.ebook_orders
  set status = 'paid',
      provider_payment_id = p_provider_payment_id,
      paid_at = coalesce(paid_at, now()),
      updated_at = now()
  where id = order_row.id;

  insert into public.payments (
    user_id,
    provider,
    provider_order_id,
    provider_payment_id,
    amount_paise,
    currency,
    status,
    related_type,
    related_id
  )
  values (
    order_row.user_id,
    'razorpay',
    p_provider_order_id,
    p_provider_payment_id,
    p_amount_paise,
    p_currency,
    'captured',
    'ebook_order',
    order_row.id
  )
  on conflict (provider_order_id) do update
  set provider_payment_id = excluded.provider_payment_id,
      amount_paise = excluded.amount_paise,
      currency = excluded.currency,
      status = excluded.status,
      related_type = excluded.related_type,
      related_id = excluded.related_id;

  return order_row.id;
end;
$$;

revoke all on function public.confirm_ebook_order_payment(text, text, integer, text, text, text)
  from public, anon, authenticated;
grant execute on function public.confirm_ebook_order_payment(text, text, integer, text, text, text)
  to service_role;

commit;
