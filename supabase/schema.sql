-- =====================================================================
-- NexaMind AI — Base de données Supabase
-- Journal du code SQL lancé dans le SQL Editor de Supabase (31/12/2026)
--
-- Les tables utilisateurs, documents, tags, documents_tags, morceaux,
-- conversations et messages ont d'abord été créées avec le Table Editor
-- de Supabase (par clics). Ce fichier rassemble ensuite, dans l'ordre :
--   1. les modifications faites par clics, réécrites ici en SQL pour mémoire ;
--   2. le code SQL réellement lancé dans le SQL Editor.
-- Schéma de référence : docs/schema-base-de-donnees.png
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Modifications faites par clics (Table Editor), pour mémoire
-- ---------------------------------------------------------------------

-- utilisateurs : rôle (membre ou admin)
-- alter table public.utilisateurs add column role text not null default 'membre'
--   check (role in ('membre', 'admin'));

-- documents : type, statut, client, secteur, fichier_url, cree_le, auteur obligatoire
-- alter table public.documents drop column categorie;
-- alter table public.documents add column type text not null
--   check (type in ('procedure', 'compte_rendu', 'faq', 'fiche_client', 'fiche_projet', 'modele'));
-- alter table public.documents rename column date to cree_le;
-- alter table public.documents add column statut text not null default 'non_verifie'
--   check (statut in ('non_verifie', 'verifie', 'archive'));
-- alter table public.documents add column client text;
-- alter table public.documents add column secteur text;
-- alter table public.documents add column fichier_url text;
-- alter table public.documents alter column id_utilisateur set not null;

-- morceaux : position du passage dans le document
-- alter table public.morceaux add column position int4 not null;

-- conversations et messages : cree_le, auteur limité à deux valeurs
-- alter table public.conversations rename column date to cree_le;
-- alter table public.messages rename column date to cree_le;
-- alter table public.messages alter column auteur set not null;
-- alter table public.messages add check (auteur in ('utilisateur', 'ia'));

-- Extension pgvector activée par Database > Extensions > vector.


-- ---------------------------------------------------------------------
-- 2. Code lancé dans le SQL Editor
-- ---------------------------------------------------------------------

-- Vecteur de chaque passage (768 dimensions, demandées à Gemini)
alter table public.morceaux add column vecteur extensions.vector(768);

-- Sources citées par l'assistant : une réponse est reliée aux passages utilisés
create table public.messages_sources (
  id_message uuid not null references public.messages(id) on delete cascade,
  id_morceau uuid not null references public.morceaux(id) on delete cascade,
  primary key (id_message, id_morceau)
);
alter table public.messages_sources enable row level security;


-- ---------------------------------------------------------------------
-- Détecteur d'administrateur, utilisé par les règles d'accès
-- ---------------------------------------------------------------------
create or replace function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.utilisateurs
    where id = auth.uid() and role = 'admin'
  );
$$;


-- ---------------------------------------------------------------------
-- Règles d'accès (RLS)
-- ---------------------------------------------------------------------

-- utilisateurs : chacun lit la liste et modifie seulement son nom
alter table public.utilisateurs enable row level security;

create policy "Lire les utilisateurs" on public.utilisateurs
  for select to authenticated using (true);

create policy "Modifier son propre profil" on public.utilisateurs
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

revoke update on public.utilisateurs from authenticated;
grant update (nom) on public.utilisateurs to authenticated;

-- documents : tout le monde lit ; on ajoute et modifie les siens ;
-- un document modifié par un membre repasse « non vérifié » ;
-- l'administrateur vérifie, archive et supprime
alter table public.documents enable row level security;

create policy "Lire les documents" on public.documents
  for select to authenticated using (true);

create policy "Ajouter ses documents" on public.documents
  for insert to authenticated
  with check (id_utilisateur = auth.uid() and statut = 'non_verifie');

create policy "Modifier ses documents ou admin" on public.documents
  for update to authenticated
  using (id_utilisateur = auth.uid() or public.est_admin())
  with check (public.est_admin() or (id_utilisateur = auth.uid() and statut = 'non_verifie'));

create policy "Supprimer : admin seulement" on public.documents
  for delete to authenticated using (public.est_admin());

-- tags : tout le monde lit et crée ; l'administrateur renomme et supprime
alter table public.tags enable row level security;

create policy "Lire les tags" on public.tags
  for select to authenticated using (true);

create policy "Créer un tag" on public.tags
  for insert to authenticated with check (true);

create policy "Gérer les tags : admin" on public.tags
  for update to authenticated using (public.est_admin());

create policy "Supprimer un tag : admin" on public.tags
  for delete to authenticated using (public.est_admin());

-- documents_tags : on ajoute ou retire un tag sur ses propres documents
alter table public.documents_tags enable row level security;

create policy "Lire les tags des documents" on public.documents_tags
  for select to authenticated using (true);

create policy "Ajouter un tag à son document" on public.documents_tags
  for insert to authenticated
  with check (exists (
    select 1 from public.documents d
    where d.id = id_document and (d.id_utilisateur = auth.uid() or public.est_admin())
  ));

create policy "Retirer un tag de son document" on public.documents_tags
  for delete to authenticated
  using (exists (
    select 1 from public.documents d
    where d.id = id_document and (d.id_utilisateur = auth.uid() or public.est_admin())
  ));

-- morceaux : tout le monde lit (l'assistant en a besoin) ;
-- l'auteur du document ou l'administrateur les gère
alter table public.morceaux enable row level security;

create policy "Lire les morceaux" on public.morceaux
  for select to authenticated using (true);

create policy "Ajouter des morceaux à son document" on public.morceaux
  for insert to authenticated
  with check (exists (
    select 1 from public.documents d
    where d.id = id_document and (d.id_utilisateur = auth.uid() or public.est_admin())
  ));

create policy "Modifier les morceaux de son document" on public.morceaux
  for update to authenticated
  using (exists (
    select 1 from public.documents d
    where d.id = id_document and (d.id_utilisateur = auth.uid() or public.est_admin())
  ));

create policy "Supprimer les morceaux de son document" on public.morceaux
  for delete to authenticated
  using (exists (
    select 1 from public.documents d
    where d.id = id_document and (d.id_utilisateur = auth.uid() or public.est_admin())
  ));

-- conversations : strictement privées
alter table public.conversations enable row level security;

create policy "Voir ses conversations" on public.conversations
  for select to authenticated using (id_utilisateur = auth.uid());

create policy "Créer ses conversations" on public.conversations
  for insert to authenticated with check (id_utilisateur = auth.uid());

create policy "Modifier ses conversations" on public.conversations
  for update to authenticated
  using (id_utilisateur = auth.uid()) with check (id_utilisateur = auth.uid());

create policy "Supprimer ses conversations" on public.conversations
  for delete to authenticated using (id_utilisateur = auth.uid());

-- messages : seulement dans ses propres conversations, jamais réécrits
alter table public.messages enable row level security;

create policy "Voir les messages de ses conversations" on public.messages
  for select to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = id_conversation and c.id_utilisateur = auth.uid()
  ));

create policy "Ajouter des messages à ses conversations" on public.messages
  for insert to authenticated
  with check (exists (
    select 1 from public.conversations c
    where c.id = id_conversation and c.id_utilisateur = auth.uid()
  ));

-- messages_sources : privées, comme les conversations
create policy "Voir les sources de ses messages" on public.messages_sources
  for select to authenticated
  using (exists (
    select 1 from public.messages m
    join public.conversations c on c.id = m.id_conversation
    where m.id = id_message and c.id_utilisateur = auth.uid()
  ));

create policy "Ajouter des sources à ses messages" on public.messages_sources
  for insert to authenticated
  with check (exists (
    select 1 from public.messages m
    join public.conversations c on c.id = m.id_conversation
    where m.id = id_message and c.id_utilisateur = auth.uid()
  ));


-- ---------------------------------------------------------------------
-- Suppression d'un utilisateur : interdite tant qu'il a des documents
-- (les documents sont la mémoire de l'entreprise, ils doivent rester)
-- ---------------------------------------------------------------------
alter table public.documents drop constraint documents_id_utilisateur_fkey;
alter table public.documents add constraint documents_id_utilisateur_fkey
  foreign key (id_utilisateur) references public.utilisateurs(id) on delete restrict;


-- ---------------------------------------------------------------------
-- Inscription : réservée à @nexaworks.fr (+ une adresse de test),
-- avec création automatique de la ligne dans utilisateurs (rôle membre)
-- L'adresse de test réelle est masquée ici : remplacer adresse-test.
-- ---------------------------------------------------------------------
create or replace function public.creer_utilisateur()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (
    lower(new.email) like '%@nexaworks.fr'
    or lower(new.email) = 'adresse-test@gmail.com'
    or lower(new.email) like 'adresse-test+%@gmail.com'
  ) then
    raise exception 'Inscription réservée aux adresses @nexaworks.fr';
  end if;
  insert into public.utilisateurs (id, nom, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nom', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

create trigger a_la_creation_utilisateur
  after insert on auth.users
  for each row execute function public.creer_utilisateur();


-- ---------------------------------------------------------------------
-- Premier administrateur (compte créé dans Authentication > Users)
-- ---------------------------------------------------------------------
-- update public.utilisateurs set role = 'admin' where email = 'adresse-test+admin@gmail.com';


-- ---------------------------------------------------------------------
-- Recherche par le sens (assistant) : les passages les plus proches
-- d'une question. Les documents archivés sont exclus. Les règles d'accès
-- (RLS) s'appliquent : la fonction s'exécute avec les droits de l'utilisateur.
-- ---------------------------------------------------------------------
create or replace function public.rechercher_passages(
  vecteur_question extensions.vector(768),
  nombre int default 6
)
returns table (
  id_morceau uuid,
  id_document uuid,
  titre text,
  statut text,
  texte text,
  similarite float
)
language sql
stable
set search_path = ''
as $$
  select
    m.id,
    d.id,
    d.titre,
    d.statut,
    m.texte,
    1 - (m.vecteur operator(extensions.<=>) vecteur_question)
  from public.morceaux m
  join public.documents d on d.id = m.id_document
  where d.statut <> 'archive'
    and m.vecteur is not null
  order by m.vecteur operator(extensions.<=>) vecteur_question
  limit nombre;
$$;


-- ---------------------------------------------------------------------
-- Fichiers originaux (PDF, Word) : stockage privé « documents ».
-- Chaque fichier est rangé dans un dossier au nom de son auteur (son id).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents', 'documents', false, 10485760,
  array['application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;

create policy "Lire les fichiers des documents" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents');

create policy "Déposer un fichier dans son dossier" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Retirer un fichier de son dossier" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);


-- ---------------------------------------------------------------------
-- Modification des documents
--  - morceaux.actif : à chaque modification, les anciens passages sont mis
--    de côté (actif = false) au lieu d'être effacés, pour que les anciennes
--    réponses de l'assistant gardent leurs sources. L'assistant n'utilise
--    que les passages actifs.
--  - documents.texte_modifie : le texte a été modifié à la main depuis
--    l'import du fichier (le fichier original n'est plus à jour).
-- ---------------------------------------------------------------------
alter table public.morceaux add column actif boolean not null default true;
alter table public.documents add column texte_modifie boolean not null default false;

create or replace function public.rechercher_passages(
  vecteur_question extensions.vector(768),
  nombre int default 6
)
returns table (
  id_morceau uuid,
  id_document uuid,
  titre text,
  statut text,
  texte text,
  similarite float
)
language sql
stable
set search_path = ''
as $$
  select
    m.id,
    d.id,
    d.titre,
    d.statut,
    m.texte,
    1 - (m.vecteur operator(extensions.<=>) vecteur_question)
  from public.morceaux m
  join public.documents d on d.id = m.id_document
  where d.statut <> 'archive'
    and m.actif
    and m.vecteur is not null
  order by m.vecteur operator(extensions.<=>) vecteur_question
  limit nombre;
$$;


-- ---------------------------------------------------------------------
-- Photo de profil (02/01/2027)
--  - utilisateurs.photo : chemin de la photo dans le stockage « avatars »
--    (vide = on affiche l'initiale du nom)
--  - stockage « avatars » : public en lecture (simple image), 2 Mo,
--    JPG, PNG ou WebP ; chacun ne dépose et ne retire que dans son dossier
-- ---------------------------------------------------------------------
alter table public.utilisateurs add column photo text;
grant update (nom, photo) on public.utilisateurs to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Lire les photos de profil" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars');

create policy "Déposer sa photo de profil" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Retirer sa photo de profil" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
