-- valid_profile_links checks the links on a profile (the profiles_links_https CHECK).
-- Only signed-in users write profiles, so only they (and the service role) need it.
--
-- profile_customization granted it to authenticated but never took it back from
-- PUBLIC, so a schema built from these migrations let anyone call it, anon
-- included (Postgres gives EXECUTE on a new function to PUBLIC). Production
-- already has this revoke: it was applied there as "profile_links_fn_grant",
-- which never made it into the repository. This brings the two in line; on
-- production it changes nothing.
revoke execute on function public.valid_profile_links(text[]) from public, anon;
grant execute on function public.valid_profile_links(text[]) to authenticated, service_role;
