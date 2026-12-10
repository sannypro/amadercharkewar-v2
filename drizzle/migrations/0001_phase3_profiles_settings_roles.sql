
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text check (display_name is null or char_length(display_name) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.profiles(email);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own or super admin read profile" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'super_admin'));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles(id, email) select id, email from auth.users on conflict do nothing;

create table public.site_settings (
  key text primary key check (key ~ '^[a-z_]{2,50}$'),
  value text,
  updated_at timestamptz not null default now(),
  id uuid not null default gen_random_uuid() unique
);
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "settings public read" on public.site_settings for select using (true);
create policy "settings super admin write" on public.site_settings for all to authenticated using (public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'super_admin'));
create trigger settings_touch before update on public.site_settings for each row execute function public.touch_updated_at();
create trigger settings_audit after insert or update or delete on public.site_settings for each row execute function public.audit_trigger();
insert into public.site_settings(key, value) values
 ('contact_email', null), ('contact_phone', null), ('beta_notice', 'বেটা সংস্করণ');

alter table public.wards add column updated_at timestamptz not null default now();
create trigger wards_touch before update on public.wards for each row execute function public.touch_updated_at();
create trigger wards_audit after insert or update or delete on public.wards for each row execute function public.audit_trigger();

create or replace function public.set_user_role(_user_id uuid, _role app_role, _grant boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'super_admin') then raise exception 'forbidden'; end if;
  if _user_id = auth.uid() then raise exception 'cannot change own role'; end if;
  if _role = 'super_admin' then raise exception 'super admin cannot be assigned'; end if;
  if _grant then
    insert into public.user_roles(user_id, role) values (_user_id, _role) on conflict do nothing;
  else
    delete from public.user_roles where user_id = _user_id and role = _role;
  end if;
  insert into public.audit_logs(actor_id, action, table_name, record_id, details)
  values (auth.uid(), case when _grant then 'GRANT_ROLE' else 'REVOKE_ROLE' end, 'user_roles', _user_id, jsonb_build_object('role', _role));
end $$;
revoke execute on function public.set_user_role(uuid, app_role, boolean) from public, anon;
grant execute on function public.set_user_role(uuid, app_role, boolean) to authenticated;
