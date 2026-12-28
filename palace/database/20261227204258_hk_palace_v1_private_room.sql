create table public.hk_palace_v1 (
 id integer primary key check(id=1), rev bigint not null default 0,
 room jsonb not null default '{}'::jsonb, touched timestamptz not null default now()
);
alter table public.hk_palace_v1 enable row level security;
revoke all on public.hk_palace_v1 from public,anon,authenticated;
grant select,update on public.hk_palace_v1 to service_role;
insert into public.hk_palace_v1(id) values(1);

-- The only caller is the server after checking the Supabase Auth token.
create function public.hk_palace_read_v1(actor uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
 select jsonb_build_object('rev',r.rev,'room',r.room,
    'name',p.username,'elo',p.elo_rating,
    'blocks',coalesce((select jsonb_agg(case when b.blocker_id=actor then b.blocked_id else b.blocker_id end)
      from public.user_blocks b where b.blocker_id=actor or b.blocked_id=actor),'[]'::jsonb))
 from public.hk_palace_v1 r cross join public.profiles p
 where p.id=actor and r.id=1
$$;

create function public.hk_palace_commit_v1(expected bigint, nextroom jsonb, notify_room boolean) returns boolean
language plpgsql volatile security invoker set search_path = '' as $$
begin
 update public.hk_palace_v1 set rev=rev+1,room=nextroom,touched=clock_timestamp()
  where id=1 and rev=expected;
 if not found then return false; end if;
 if notify_room then
   perform realtime.send(jsonb_build_object('rev',expected+1),'sync','hk:v1:updates',true);
 end if;
 return true;
end $$;

revoke all on function public.hk_palace_read_v1(uuid),public.hk_palace_commit_v1(bigint,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.hk_palace_read_v1(uuid),public.hk_palace_commit_v1(bigint,jsonb,boolean) to service_role;

-- Only ephemeral movement goes through client broadcasts. No names, chats or moves.
create policy hk_palace_receive_v1 on realtime.messages for select to authenticated
using (extension='broadcast' and ((select realtime.topic())='hk:v1:updates'
 or (select realtime.topic()) ~ '^hk:v1:p:[0-9a-f-]{36}$'));
create policy hk_palace_publish_v1 on realtime.messages for insert to authenticated
with check (extension='broadcast' and (select realtime.topic()) = 'hk:v1:p:'||(select auth.uid())::text);
