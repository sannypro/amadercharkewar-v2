
create type public.app_role as enum ('super_admin','editor','moderator','representative','resident');
create type public.complaint_status as enum ('submitted','under_review','forwarded','in_progress','resolved','rejected');
create type public.verification_status as enum ('unverified','preliminary','verified');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique(user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id=_user_id and role=_role)
$$;
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id=_user_id and role in ('super_admin','editor','moderator'))
$$;
create policy "own roles readable" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'super_admin'));

-- audit
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  table_name text not null,
  record_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "super admin reads audit" on public.audit_logs for select to authenticated using (public.has_role(auth.uid(),'super_admin'));

create or replace function public.audit_trigger() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs(actor_id, action, table_name, record_id, details)
  values (auth.uid(), tg_op, tg_table_name, coalesce((case when tg_op='DELETE' then old.id else new.id end), null),
    case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end);
  return coalesce(new, old);
end $$;

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

-- claim super admin: only when none exists
create or replace function public.claim_super_admin() returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  if exists(select 1 from public.user_roles where role='super_admin') then return false; end if;
  insert into public.user_roles(user_id, role) values (auth.uid(), 'super_admin');
  insert into public.audit_logs(actor_id, action, table_name, record_id) values (auth.uid(),'CLAIM_SUPER_ADMIN','user_roles',auth.uid());
  return true;
end $$;
create or replace function public.super_admin_exists() returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where role='super_admin') $$;
grant execute on function public.claim_super_admin() to authenticated;
grant execute on function public.super_admin_exists() to anon, authenticated;

-- wards & villages
create table public.wards (
  id uuid primary key default gen_random_uuid(),
  number int not null unique,
  name_bn text not null,
  created_at timestamptz not null default now()
);
grant select on public.wards to anon, authenticated;
grant insert, update, delete on public.wards to authenticated;
grant all on public.wards to service_role;
alter table public.wards enable row level security;
create policy "wards public" on public.wards for select using (true);
create policy "wards admin" on public.wards for all to authenticated using (public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'super_admin'));

create table public.villages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_bn text not null,
  name_en text,
  ward_id uuid not null references public.wards(id),
  description text,
  public_facilities text,
  education text,
  health text,
  infrastructure text,
  source_url text,
  source_updated_at date,
  verification_status verification_status not null default 'preliminary',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.villages(ward_id);
grant select on public.villages to anon, authenticated;
grant insert, update, delete on public.villages to authenticated;
grant all on public.villages to service_role;
alter table public.villages enable row level security;
create policy "villages public" on public.villages for select using (true);
create policy "villages admin" on public.villages for all to authenticated using (public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'super_admin'));
create trigger villages_touch before update on public.villages for each row execute function public.touch_updated_at();
create trigger villages_audit after insert or update or delete on public.villages for each row execute function public.audit_trigger();

-- representatives
create table public.representatives (
  id uuid primary key default gen_random_uuid(),
  position text not null, -- chairman | ward_member | reserved_women
  ward_id uuid references public.wards(id),
  name_bn text,
  term text,
  responsibilities text,
  photo_url text,
  user_id uuid,
  account_enabled boolean not null default false,
  source_url text,
  verification_status verification_status not null default 'unverified',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.representatives to anon, authenticated;
grant insert, update, delete on public.representatives to authenticated;
grant all on public.representatives to service_role;
alter table public.representatives enable row level security;
create policy "reps public verified" on public.representatives for select using (verification_status='verified' or public.is_staff(auth.uid()));
create policy "reps admin" on public.representatives for all to authenticated using (public.has_role(auth.uid(),'super_admin')) with check (public.has_role(auth.uid(),'super_admin'));
create trigger reps_audit after insert or update or delete on public.representatives for each row execute function public.audit_trigger();

-- complaints (public part)
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  tracking_no text not null unique,
  title text not null,
  description text not null,
  category text not null,
  village_id uuid references public.villages(id),
  ward_id uuid references public.wards(id),
  location text,
  wants_public boolean not null default false,
  is_published boolean not null default false,
  status complaint_status not null default 'submitted',
  status_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.complaints(village_id);
create index on public.complaints(is_published);
grant select on public.complaints to anon, authenticated;
grant update on public.complaints to authenticated;
grant all on public.complaints to service_role;
alter table public.complaints enable row level security;
create policy "published complaints" on public.complaints for select using ((is_published and wants_public) or public.is_staff(auth.uid()));
create policy "staff update complaints" on public.complaints for update to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'moderator')) with check (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'moderator'));
create trigger complaints_touch before update on public.complaints for each row execute function public.touch_updated_at();
create trigger complaints_audit after update on public.complaints for each row execute function public.audit_trigger();

-- private complainant data
create table public.complaint_private (
  complaint_id uuid primary key references public.complaints(id) on delete cascade,
  is_anonymous boolean not null default true,
  name text,
  phone text,
  pin_hash text not null,
  created_at timestamptz not null default now()
);
grant select on public.complaint_private to authenticated;
grant all on public.complaint_private to service_role;
alter table public.complaint_private enable row level security;
create policy "staff read private" on public.complaint_private for select to authenticated using (public.has_role(auth.uid(),'super_admin') or public.has_role(auth.uid(),'moderator'));

create table public.complaint_updates (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  status complaint_status not null,
  note text,
  actor_id uuid,
  created_at timestamptz not null default now()
);
create index on public.complaint_updates(complaint_id);
grant select on public.complaint_updates to anon, authenticated;
grant all on public.complaint_updates to service_role;
alter table public.complaint_updates enable row level security;
create policy "updates visible with complaint" on public.complaint_updates for select using (exists(select 1 from public.complaints c where c.id=complaint_id));

create or replace function public.log_complaint_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op='INSERT' or new.status is distinct from old.status then
    insert into public.complaint_updates(complaint_id,status,note,actor_id) values (new.id,new.status,new.status_note,auth.uid());
  end if;
  return new;
end $$;
create trigger complaints_status_log after insert or update on public.complaints for each row execute function public.log_complaint_status();

create extension if not exists pgcrypto with schema extensions;

create or replace function public.submit_complaint(
  _title text, _description text, _category text, _village_id uuid, _location text,
  _wants_public boolean, _is_anonymous boolean, _name text, _phone text, _pin text
) returns text language plpgsql security definer set search_path = public, extensions as $$
declare _tn text; _id uuid; _ward uuid;
begin
  if length(coalesce(_title,'')) < 5 or length(_title) > 200 then raise exception 'invalid title'; end if;
  if length(coalesce(_description,'')) < 20 or length(_description) > 5000 then raise exception 'invalid description'; end if;
  if _pin !~ '^[0-9]{4,8}$' then raise exception 'invalid pin'; end if;
  if (select count(*) from public.complaints where created_at > now() - interval '1 minute') > 20 then raise exception 'rate limited'; end if;
  select ward_id into _ward from public.villages where id=_village_id;
  if _ward is null then raise exception 'invalid village'; end if;
  _tn := 'CK-' || to_char(now(),'YYMMDD') || '-' || upper(substr(encode(gen_random_bytes(4),'hex'),1,6));
  insert into public.complaints(tracking_no,title,description,category,village_id,ward_id,location,wants_public)
    values (_tn, _title, _description, left(_category,60), _village_id, _ward, left(_location,300), _wants_public) returning id into _id;
  insert into public.complaint_private(complaint_id,is_anonymous,name,phone,pin_hash)
    values (_id, _is_anonymous, case when _is_anonymous then null else left(_name,100) end, case when _is_anonymous then null else left(_phone,20) end, crypt(_pin, gen_salt('bf')));
  return _tn;
end $$;
grant execute on function public.submit_complaint(text,text,text,uuid,text,boolean,boolean,text,text,text) to anon, authenticated;

create or replace function public.track_complaint(_tracking_no text, _pin text)
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare c public.complaints; p public.complaint_private;
begin
  select * into c from public.complaints where tracking_no = upper(trim(_tracking_no));
  if c.id is null then return null; end if;
  select * into p from public.complaint_private where complaint_id=c.id;
  if p.pin_hash <> crypt(_pin, p.pin_hash) then return null; end if;
  return jsonb_build_object('tracking_no',c.tracking_no,'title',c.title,'status',c.status,'status_note',c.status_note,'created_at',c.created_at,'is_published',c.is_published,
    'history',(select coalesce(jsonb_agg(jsonb_build_object('status',u.status,'note',u.note,'created_at',u.created_at) order by u.created_at),'[]'::jsonb) from public.complaint_updates u where u.complaint_id=c.id));
end $$;
grant execute on function public.track_complaint(text,text) to anon, authenticated;

-- generic content tables
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text,
  village_id uuid references public.villages(id), ward_id uuid references public.wards(id),
  allocation numeric, expenditure numeric, funding_source text, contractor text,
  start_date date, expected_end date, status text not null default 'planned',
  fiscal_year text, source_url text,
  verification_status verification_status not null default 'unverified',
  is_demo boolean not null default false, is_published boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, source_url text, published_at timestamptz not null default now(),
  is_published boolean not null default false, is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, source_url text, published_at timestamptz not null default now(),
  is_published boolean not null default false, is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.financial_records (
  id uuid primary key default gen_random_uuid(),
  fiscal_year text not null, kind text not null, -- budget | allocation | expenditure
  title text not null, amount numeric not null, source_url text,
  verification_status verification_status not null default 'unverified',
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null, category text, file_url text not null, fiscal_year text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  question text not null, asker_name text, representative_id uuid references public.representatives(id),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  representative_id uuid references public.representatives(id),
  author_id uuid, body text not null, is_published boolean not null default false,
  created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['projects','notices','news','financial_records','documents','questions','answers'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "public published" on public.%I for select using (is_published or public.is_staff(auth.uid()))', t);
    execute format('create policy "staff write" on public.%I for all to authenticated using (public.has_role(auth.uid(),''super_admin'') or public.has_role(auth.uid(),''editor'')) with check (public.has_role(auth.uid(),''super_admin'') or public.has_role(auth.uid(),''editor''))', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_trigger()', t||'_audit', t);
  end loop;
end $$;

create or replace function public.submit_question(_question text, _name text) returns void language plpgsql security definer set search_path = public as $$
begin
  if length(coalesce(_question,'')) < 10 or length(_question) > 1000 then raise exception 'invalid question'; end if;
  if (select count(*) from public.questions where created_at > now() - interval '1 minute') > 20 then raise exception 'rate limited'; end if;
  insert into public.questions(question, asker_name) values (_question, left(nullif(trim(_name),''),80));
end $$;
grant execute on function public.submit_question(text,text) to anon, authenticated;

create or replace function public.public_stats() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'villages',(select count(*) from public.villages),
    'wards',(select count(*) from public.wards),
    'complaints_total',(select count(*) from public.complaints),
    'complaints_resolved',(select count(*) from public.complaints where status='resolved'),
    'projects',(select count(*) from public.projects where is_published),
    'questions',(select count(*) from public.questions where is_published))
$$;
grant execute on function public.public_stats() to anon, authenticated;

-- seed wards & villages
insert into public.wards(number,name_bn) select n, 'ওয়ার্ড ' || n from generate_series(1,9) n;
insert into public.villages(slug,name_bn,ward_id,source_url,verification_status)
select v.slug, v.name, w.id, 'https://charkewarup.munshiganj.gov.bd', 'preliminary'
from (values
 ('charkewar',1,'চরকেওয়ার'),('torki',2,'টরকী'),
 ('uttar-guherkandi',3,'উত্তর গুহেরকান্দি'),('dakshin-guherkandi',3,'দক্ষিণ গুহেরকান্দি'),('hamidpur',3,'হামিদপুর'),
 ('bhitihogla',4,'ভিটিহোগলা'),('hoglakandi',5,'হোগলাকান্দি'),
 ('kadamtali',6,'কদমতলী'),('nalbuniakandi',6,'নলবুনিয়াকান্দি'),('chhoto-mollakandi',6,'ছোট মোল্লাকান্দি'),('khaskandi',6,'খাসকান্দি'),
 ('baghaikandi',7,'বাঘাইকান্দি'),('torki-islampur',7,'টরকী ইসলামপুর'),('fultola-ward-7',7,'ফুলতলা'),
 ('dakshin-charmashura',8,'দক্ষিণ চরমশুরা'),('basarchar',8,'বসারচর'),('charjhapta',8,'চরঝাপটা'),('moddhochar-ramjanbeg',8,'মধ্যচর রমজানবেগ'),
 ('uttar-charmashura',9,'উত্তর চরমশুরা'),('fultola-ward-9',9,'ফুলতলা')
) as v(slug,ward,name) join public.wards w on w.number=v.ward;
