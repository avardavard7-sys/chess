alter function public.hk_palace_read_v1(uuid) security definer;
create policy hk_palace_client_deny_v1 on public.hk_palace_v1 as restrictive for all to anon,authenticated using(false) with check(false);
