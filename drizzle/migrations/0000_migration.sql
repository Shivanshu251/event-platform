create type public.app_role as enum ('admin', 'org');

create table public.organizations (
  id uuid primary key,
  name text not null,
  email text not null,
  phone text,
  description text,
  logo_url text,
  is_active boolean not null default true,
  role text not null default 'org',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.organizations to authenticated;
grant all on public.organizations to service_role;
alter table public.organizations enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "org select" on public.organizations for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "org update" on public.organizations for update to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "org insert" on public.organizations for insert to authenticated
  with check (id = (select auth.uid()));

-- prevent orgs from changing their own is_active / role
create or replace function public.protect_org_fields() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    new.is_active := old.is_active;
    new.role := old.role;
  end if;
  return new;
end $$;
create trigger organizations_protect before update on public.organizations for each row execute function public.protect_org_fields();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.organizations (id, name, email, phone, description, logo_url)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data->>'org_name',''), split_part(new.email,'@',1)), 120),
    new.email,
    left(new.raw_user_meta_data->>'phone', 20),
    left(new.raw_user_meta_data->>'description', 1000),
    left(new.raw_user_meta_data->>'logo_url', 500)
  ) on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'org') on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  name text not null,
  slug text not null unique,
  description text,
  category text,
  date date,
  start_time time,
  end_time time,
  mode text not null default 'offline' check (mode in ('online','offline')),
  venue text,
  organizer_name text,
  contact_email text,
  contact_phone text,
  banner_url text,
  logo_url text,
  images jsonb not null default '[]'::jsonb,
  video_url text,
  status text not null default 'draft' check (status in ('draft','published','closed','taken_down')),
  max_registrations integer,
  registered_count integer not null default 0,
  reg_start timestamptz,
  reg_end timestamptz,
  page_config jsonb not null default '{}'::jsonb,
  form_fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index events_org_idx on public.events (org_id, created_at desc);
grant select on public.events to anon;
grant select, insert, update, delete on public.events to authenticated;
grant all on public.events to service_role;
alter table public.events enable row level security;

create or replace function public.org_is_active(_org uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_active from public.organizations where id = _org), false)
$$;
grant execute on function public.org_is_active(uuid) to anon, authenticated, service_role;

create policy "public read events" on public.events for select to anon
  using (status in ('published','closed') and public.org_is_active(org_id));
create policy "auth read events" on public.events for select to authenticated
  using (org_id = (select auth.uid()) or (status in ('published','closed') and public.org_is_active(org_id)) or (select public.has_role((select auth.uid()), 'admin')));
create policy "own insert events" on public.events for insert to authenticated with check (org_id = (select auth.uid()));
create policy "own update events" on public.events for update to authenticated
  using (org_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "own delete events" on public.events for delete to authenticated using (org_id = (select auth.uid()));

create or replace function public.protect_event_fields() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.registered_count := 0;
  else
    if current_user <> 'postgres' and not coalesce(current_setting('utsav.rpc', true),'') = '1' then
      new.registered_count := old.registered_count;
    end if;
    if old.status = 'taken_down' and new.status <> 'taken_down' and not public.has_role(auth.uid(),'admin') then
      new.status := 'taken_down';
    end if;
  end if;
  return new;
end $$;
create trigger events_protect before insert or update on public.events for each row execute function public.protect_event_fields();

create table public.ticket_categories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  quantity integer not null default 100 check (quantity >= 0),
  registered_count integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index ticket_categories_event_idx on public.ticket_categories (event_id);
grant select on public.ticket_categories to anon;
grant select, insert, update, delete on public.ticket_categories to authenticated;
grant all on public.ticket_categories to service_role;
alter table public.ticket_categories enable row level security;
create policy "public read tickets" on public.ticket_categories for select to anon
  using (event_id in (select id from public.events));
create policy "auth read tickets" on public.ticket_categories for select to authenticated
  using (event_id in (select id from public.events));
create policy "own insert tickets" on public.ticket_categories for insert to authenticated
  with check (event_id in (select id from public.events where org_id = (select auth.uid())));
create policy "own update tickets" on public.ticket_categories for update to authenticated
  using (event_id in (select id from public.events where org_id = (select auth.uid())));
create policy "own delete tickets" on public.ticket_categories for delete to authenticated
  using (event_id in (select id from public.events where org_id = (select auth.uid())) and registered_count = 0);

create or replace function public.protect_ticket_fields() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.registered_count := 0;
  elsif coalesce(current_setting('utsav.rpc', true),'') <> '1' then new.registered_count := old.registered_count;
  end if;
  return new;
end $$;
create trigger tickets_protect before insert or update on public.ticket_categories for each row execute function public.protect_ticket_fields();

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  ticket_category_id uuid references public.ticket_categories(id) on delete set null,
  registration_code text not null unique,
  answers jsonb not null default '{}'::jsonb,
  email text,
  created_at timestamptz not null default now()
);
create index registrations_event_idx on public.registrations (event_id, created_at desc);
create index registrations_ticket_idx on public.registrations (ticket_category_id);
grant select, delete on public.registrations to authenticated;
grant all on public.registrations to service_role;
alter table public.registrations enable row level security;
create policy "own read regs" on public.registrations for select to authenticated
  using (event_id in (select id from public.events where org_id = (select auth.uid())) or (select public.has_role((select auth.uid()), 'admin')));
create policy "own delete regs" on public.registrations for delete to authenticated
  using (event_id in (select id from public.events where org_id = (select auth.uid())));

create or replace function public.gen_reg_code() returns text language plpgsql as $$
declare chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; code text; i int;
begin
  loop
    code := 'UTS-';
    for i in 1..5 loop code := code || substr(chars, 1 + floor(random()*length(chars))::int, 1); end loop;
    exit when not exists (select 1 from public.registrations where registration_code = code);
  end loop;
  return code;
end $$;

create or replace function public.register_for_event(p_event_id uuid, p_ticket_id uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  ev public.events%rowtype;
  tk public.ticket_categories%rowtype;
  f jsonb; k text; v text; ftype text; req boolean; v_email text := null; code text;
begin
  select * into ev from public.events where id = p_event_id for update;
  if not found or ev.status not in ('published','closed') or not public.org_is_active(ev.org_id) then
    raise exception 'EVENT_NOT_FOUND' using errcode = 'P0001';
  end if;
  if ev.status <> 'published' then raise exception 'REG_CLOSED' using errcode = 'P0001'; end if;
  if ev.reg_start is not null and now() < ev.reg_start then raise exception 'REG_NOT_OPEN' using errcode = 'P0001'; end if;
  if ev.reg_end is not null and now() > ev.reg_end then raise exception 'REG_CLOSED' using errcode = 'P0001'; end if;
  if ev.max_registrations is not null and ev.registered_count >= ev.max_registrations then
    raise exception 'SOLD_OUT' using errcode = 'P0001';
  end if;
  select * into tk from public.ticket_categories where id = p_ticket_id and event_id = p_event_id for update;
  if not found then raise exception 'INVALID_TICKET' using errcode = 'P0001'; end if;
  if tk.registered_count >= tk.quantity then raise exception 'TICKET_SOLD_OUT' using errcode = 'P0001'; end if;

  if jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 20000 then
    raise exception 'INVALID_ANSWERS' using errcode = 'P0001';
  end if;
  for f in select * from jsonb_array_elements(ev.form_fields) loop
    k := f->>'key'; ftype := f->>'type'; req := coalesce((f->>'required')::boolean, false);
    if jsonb_typeof(p_answers->k) = 'array' then
      v := case when jsonb_array_length(p_answers->k) > 0 then 'x' else '' end;
    else
      v := trim(coalesce(p_answers->>k, ''));
    end if;
    if req and v = '' then raise exception 'FIELD_REQUIRED:%', f->>'label' using errcode = 'P0001'; end if;
    if v <> '' and ftype = 'email' and v !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      raise exception 'FIELD_INVALID:%', f->>'label' using errcode = 'P0001'; end if;
    if v <> '' and ftype = 'phone' and v !~ '^\+?[0-9 ()-]{7,20}$' then
      raise exception 'FIELD_INVALID:%', f->>'label' using errcode = 'P0001'; end if;
    if v <> '' and ftype = 'number' and v !~ '^-?[0-9]+(\.[0-9]+)?$' then
      raise exception 'FIELD_INVALID:%', f->>'label' using errcode = 'P0001'; end if;
    if ftype = 'email' and v <> '' and v_email is null then v_email := lower(v); end if;
  end loop;

  perform set_config('utsav.rpc', '1', true);
  update public.events set registered_count = registered_count + 1 where id = ev.id;
  update public.ticket_categories set registered_count = registered_count + 1 where id = tk.id;
  code := public.gen_reg_code();
  insert into public.registrations (event_id, ticket_category_id, registration_code, answers, email)
  values (ev.id, tk.id, code, p_answers, v_email);
  perform set_config('utsav.rpc', '0', true);

  return jsonb_build_object('registration_code', code, 'ticket_name', tk.name, 'email', v_email);
end $$;
revoke execute on function public.register_for_event(uuid, uuid, jsonb) from public;
grant execute on function public.register_for_event(uuid, uuid, jsonb) to anon, authenticated;

-- admin platform stats
create or replace function public.admin_stats() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'FORBIDDEN'; end if;
  return jsonb_build_object(
    'orgs', (select count(*) from public.organizations),
    'events', (select count(*) from public.events),
    'registrations', (select count(*) from public.registrations));
end $$;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;