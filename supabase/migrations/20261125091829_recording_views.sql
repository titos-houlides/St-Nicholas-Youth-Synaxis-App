-- PREPARED ONLY. Apply to production only after explicit approval.
-- Aggregates only: no historic values, IPs, accounts, user agents or fingerprints.
begin;
create schema synaxis_view_private;
revoke all on schema synaxis_view_private from public, anon, authenticated;
grant usage on schema synaxis_view_private to service_role;

create table public.synaxis_recording_views (
 recording_id uuid primary key references public.synaxis_recordings(id) on delete cascade,
 views bigint not null default 0 check (views >= 0)
);
alter table public.synaxis_recording_views enable row level security;
revoke all on public.synaxis_recording_views from public, anon, authenticated;
grant select on public.synaxis_recording_views to anon, authenticated;
grant all on public.synaxis_recording_views to service_role;
create policy recording_views_public_read on public.synaxis_recording_views
 for select to anon, authenticated using (exists (
  select 1 from public.synaxis_recordings r where r.id = recording_id and r.published = true
 ));

create table synaxis_view_private.attempts (
 session_hash text not null check (session_hash ~ '^[0-9a-f]{64}$'),
 recording_id uuid not null references public.synaxis_recordings(id) on delete cascade,
 ticket uuid not null,
 started_at timestamptz not null,
 counted_at timestamptz,
 expires_at timestamptz not null,
 primary key (session_hash, recording_id)
);
create index recording_view_attempt_expiry on synaxis_view_private.attempts(expires_at);
create table synaxis_view_private.rate_windows (
 key text not null,
 bucket timestamptz not null,
 hits integer not null,
 primary key (key, bucket)
);
alter table synaxis_view_private.attempts enable row level security;
alter table synaxis_view_private.rate_windows enable row level security;
revoke all on all tables in schema synaxis_view_private from public, anon, authenticated;
grant all on all tables in schema synaxis_view_private to service_role;

create function synaxis_view_private.take_quota(p_key text, p_bucket timestamptz, p_limit integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
 insert into synaxis_view_private.rate_windows(key,bucket,hits) values(p_key,p_bucket,1)
 on conflict(key,bucket) do update set hits = least(synaxis_view_private.rate_windows.hits+1,p_limit+1)
 returning hits into n;
 return n <= p_limit;
end;
$$;
revoke all on function synaxis_view_private.take_quota(text,timestamptz,integer) from public, anon, authenticated;
grant execute on function synaxis_view_private.take_quota(text,timestamptz,integer) to service_role;

-- Only the Edge Function's server-side service role may call this RPC.
-- Invoker permissions, explicit grants, no SECURITY DEFINER privilege bypass.
create function public.synaxis_recording_view(p_action text,p_recording_id uuid,p_session_hash text,p_ticket uuid)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
 t timestamptz := clock_timestamp();
 bucket timestamptz := date_trunc('minute',t);
 a synaxis_view_private.attempts%rowtype;
 total bigint := 0;
 wait_ms integer;
begin
 if p_action is null or p_action not in ('start','complete') or p_session_hash is null or p_session_hash !~ '^[0-9a-f]{64}$' or p_ticket is null then
  return jsonb_build_object('status','invalid');
 end if;
 -- Serialize the tiny counting critical section, including shared quotas.
 perform pg_advisory_xact_lock(48297321);
 t := clock_timestamp(); bucket := date_trunc('minute',t);
 delete from synaxis_view_private.attempts where expires_at <= t;
 delete from synaxis_view_private.rate_windows rw where rw.bucket < t - interval '5 minutes';
 if not synaxis_view_private.take_quota('global:requests',bucket,120)
 or not synaxis_view_private.take_quota('session:'||p_session_hash,bucket,20) then
  return jsonb_build_object('status','rate_limited');
 end if;
 perform 1 from public.synaxis_recordings r where r.id=p_recording_id and r.published=true;
 if not found then return jsonb_build_object('status','not_found'); end if;
 select v.views into total from public.synaxis_recording_views v where v.recording_id=p_recording_id;
 total := coalesce(total,0);
 select * into a from synaxis_view_private.attempts where session_hash=p_session_hash and recording_id=p_recording_id;
 if found and a.counted_at is not null then
  return jsonb_build_object('status','ok','counted',true,'views',total);
 end if;
 if p_action='start' then
  if a.ticket is null then
   insert into synaxis_view_private.attempts values(p_session_hash,p_recording_id,p_ticket,t,null,t+interval '24 hours') returning * into a;
  elsif a.started_at < t-interval '15 minutes' then
   update synaxis_view_private.attempts set ticket=p_ticket,started_at=t,expires_at=t+interval '24 hours'
    where session_hash=p_session_hash and recording_id=p_recording_id returning * into a;
  end if;
  wait_ms := greatest(0,10000-floor(extract(epoch from (t-a.started_at))*1000)::integer);
  return jsonb_build_object('status','ok','counted',false,'ticket',a.ticket,'wait_ms',wait_ms,'views',total);
 end if;
 if a.ticket is null or a.ticket <> p_ticket then return jsonb_build_object('status','invalid'); end if;
 if a.started_at < t-interval '15 minutes' then return jsonb_build_object('status','expired'); end if;
 if t-a.started_at < interval '10 seconds' then return jsonb_build_object('status','too_early'); end if;
 if not synaxis_view_private.take_quota('recording:'||p_recording_id::text,bucket,10)
 or not synaxis_view_private.take_quota('global:counts',bucket,40) then
  return jsonb_build_object('status','rate_limited');
 end if;
 update synaxis_view_private.attempts set counted_at=t where session_hash=p_session_hash and recording_id=p_recording_id;
 insert into public.synaxis_recording_views(recording_id,views) values(p_recording_id,1)
 on conflict(recording_id) do update set views=public.synaxis_recording_views.views+1 returning views into total;
 return jsonb_build_object('status','ok','counted',true,'views',total);
end;
$$;
revoke all on function public.synaxis_recording_view(text,uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.synaxis_recording_view(text,uuid,text,uuid) to service_role;
commit;