-- ─────────────────────────────────────────────────────────────
-- Story 1.4 — Bridge Supabase Auth ↔ Payload `utilisateurs`
-- ─────────────────────────────────────────────────────────────
-- À chaque insert dans auth.users, on crée une ligne miroir dans
-- public.utilisateurs avec les champs requis par Payload (cf. story 1.4 AC-3,
-- collection collections/Utilisateurs.ts). Idem pour update email + soft
-- delete (mark `verifie` à false côté Payload — la suppression complète
-- relève de la story 6.7 "RGPD account deletion").
--
-- Sécurité : functions SECURITY DEFINER → exécutées avec les droits de leur
-- propriétaire (postgres). Les triggers passent outre RLS, ce qui est
-- nécessaire pour insérer dans public.utilisateurs depuis le contexte
-- supabase_auth_admin qui n'a pas les droits applicatifs.
-- ─────────────────────────────────────────────────────────────

-- ─── Insert : auth.users → public.utilisateurs ───────────────
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.utilisateurs (
    supabase_uid,
    email,
    nom,
    role,
    verifie,
    updated_at,
    created_at
  )
  values (
    new.id::text,
    new.email,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    ),
    'utilisateur',
    false,
    now(),
    now()
  )
  on conflict (supabase_uid) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ─── Update : sync email change auth.users → utilisateurs ────
create or replace function public.handle_auth_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.email is distinct from new.email then
    update public.utilisateurs
       set email = new.email,
           updated_at = now()
     where supabase_uid = new.id::text;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update on auth.users
  for each row execute function public.handle_auth_user_email_change();

-- ─── Soft delete : mark verifie=false (purge full = story 6.7) ───
create or replace function public.handle_auth_user_deleted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.utilisateurs
     set verifie = false,
         updated_at = now()
   where supabase_uid = old.id::text;
  return old;
end;
$$;

drop trigger if exists on_auth_user_deleted on auth.users;
create trigger on_auth_user_deleted
  after delete on auth.users
  for each row execute function public.handle_auth_user_deleted();
