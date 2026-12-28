-- A stand-in for the parts of an Amplify Gen 3 backend the migrations rely on, so the
-- policies can be tested on a plain Postgres 17. The real stack is tested through the Data API.
-- Roles are cluster-wide, so a second test database finds them already there.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end
$$;
create schema auth;
create table auth."user" (id text primary key, email text unique, name text);
create function auth.uid() returns text language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '') $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
