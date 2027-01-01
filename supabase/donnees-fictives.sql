-- =====================================================================
-- NexaMind AI — Documents fictifs pour la démonstration
--
-- Tout est inventé : NexaWorks, ses employés, ses clients, les montants.
-- Aucune donnée réelle, car les passages seront envoyés à Gemini (offre
-- gratuite, qui permet à Google d'utiliser les données).
--
-- À lancer une seule fois dans le SQL Editor de Supabase.
-- Auteur des documents : le compte administrateur.
-- Les questions de test qui vont avec : docs/questions-test.md
-- =====================================================================

-- Sécurité : arrêter tout s'il n'y a pas encore d'administrateur.
do $$
begin
  if not exists (select 1 from public.utilisateurs where role = 'admin') then
    raise exception 'Aucun administrateur : créer d''abord le compte admin.';
  end if;
end $$;


-- ---------------------------------------------------------------------
-- 1. Tags
-- ---------------------------------------------------------------------
insert into public.tags (nom)
select t.nom
from unnest(array[
  'RH', 'frais', 'onboarding', 'méthode', 'facturation',
  'support', 'projet', 'client', 'modèle'
]) as t(nom)
where not exists (select 1 from public.tags where tags.nom = t.nom);


-- ---------------------------------------------------------------------
-- 2. Documents
-- ---------------------------------------------------------------------
insert into public.documents
  (titre, contenu, type, statut, client, secteur, cree_le, id_utilisateur)
select d.titre, d.contenu, d.type, d.statut, d.client, d.secteur, d.cree_le,
  (select id from public.utilisateurs where role = 'admin' limit 1)
from (values

-- 1 ------------------------------------------------------------------
($t$Note de frais : se faire rembourser ses dépenses professionnelles$t$,
$t$Cette procédure explique comment un salarié de NexaWorks se fait rembourser les dépenses engagées pour son travail : déplacements chez un client, repas, transports.

Délai : toute note de frais doit être déclarée au plus tard 30 jours après la dépense, dans l'espace « Frais » de l'intranet. Passé ce délai, la dépense n'est plus remboursée.

Déplacements en voiture personnelle : NexaWorks rembourse 0,40 € par kilomètre parcouru. Indiquer l'adresse de départ, l'adresse du client et le nombre de kilomètres aller-retour. Les péages et le stationnement sont remboursés sur justificatif.

Transports en commun et train : remboursés à 100 % sur présentation du billet. Le train se réserve en 2e classe.

Repas : un repas pris pendant un déplacement chez un client est remboursé jusqu'à 20 € par personne. Le repas avec un client est remboursé jusqu'à 35 € par personne, en précisant le nom du client.

Justificatifs : photographier chaque ticket ou facture et l'ajouter à la note. Sans justificatif, pas de remboursement.

Validation : le responsable de pôle valide la note sous 7 jours. Le remboursement est versé avec le salaire du mois suivant.

Contact : pour toute question, écrire à l'équipe administrative.$t$,
'procedure', 'verifie', null, null, date '2026-09-02'),

-- 2 ------------------------------------------------------------------
($t$Accompagner un nouvel indépendant : les étapes$t$,
$t$Cette procédure décrit comment NexaWorks accueille et accompagne un nouvel indépendant (travailleur à son compte qui démarre ou structure son activité).

Étape 1, le rendez-vous découverte : un entretien gratuit d'une heure, en visio ou au bureau. Le consultant écoute le projet, les difficultés et les objectifs de l'indépendant. Il ne vend rien pendant ce rendez-vous.

Étape 2, le questionnaire : après le rendez-vous, l'indépendant reçoit un questionnaire en ligne sur son activité (chiffre d'affaires, organisation, outils, temps passé sur l'administratif). Il a une semaine pour le remplir.

Étape 3, le diagnostic : le consultant rédige un diagnostic de deux pages et l'envoie sous 5 jours ouvrés après réception du questionnaire. Il présente trois priorités maximum.

Étape 4, la proposition d'accompagnement : une offre adaptée, généralement 3 ou 6 mois, avec un rendez-vous toutes les deux semaines.

Étape 5, le kit de démarrage : dès la signature, l'indépendant reçoit le kit de démarrage NexaWorks (modèle de devis, modèle de facture, tableau de suivi de trésorerie, calendrier des déclarations).

Conseil : toujours noter le compte rendu du rendez-vous découverte dans NexaMind, pour qu'un collègue puisse reprendre le dossier.$t$,
'procedure', 'verifie', null, null, date '2026-06-15'),

-- 3 ------------------------------------------------------------------
($t$Arrivée d'un nouveau salarié : les premières semaines$t$,
$t$Ce document explique comment se passent les premières semaines d'un nouveau salarié chez NexaWorks.

Le premier jour : accueil à 9 h 30 par le responsable de pôle. Remise du badge d'accès, de l'ordinateur portable et des identifiants. Visite des locaux et déjeuner d'équipe offert.

Le parrain ou la marraine : chaque nouvel arrivant est accompagné par un parrain ou une marraine, un collègue expérimenté du même pôle, pendant ses 3 premiers mois. C'est la personne à qui poser toutes les questions du quotidien. Un café ensemble est prévu chaque semaine.

La première semaine : présentation de NexaMind et des procédures principales, puis participation en observateur à au moins deux rendez-vous clients.

Les points de suivi : un point avec le responsable de pôle à la fin du premier mois, puis à la fin du troisième mois, qui marque la fin de la période d'intégration.

Matériel et accès : en cas de problème d'ordinateur ou de mot de passe, contacter le support informatique interne.$t$,
'procedure', 'verifie', null, null, date '2026-05-20'),

-- 4 ------------------------------------------------------------------
($t$FAQ : congés et télétravail$t$,
$t$Combien de jours de télétravail ai-je le droit de faire ?
Deux jours par semaine maximum, à choisir avec son responsable de pôle. Le mardi est un jour de présence obligatoire pour tout le monde (réunion d'équipe).

Comment demander des congés ?
Dans l'espace « Congés » de l'intranet. Pour une absence d'une semaine ou plus, faire la demande au moins 4 semaines à l'avance. Pour un ou deux jours, une semaine à l'avance suffit.

Combien de jours de congés ai-je par an ?
25 jours de congés payés, plus 10 jours de RTT.

Peut-on télétravailler depuis l'étranger ?
Non, le télétravail se fait depuis la France uniquement.

Qui prévient les clients pendant mon absence ?
Le salarié prévient lui-même ses clients en cours et indique un collègue de remplacement. Il met à jour la fiche client dans NexaMind avant de partir.$t$,
'faq', 'verifie', null, null, date '2026-04-03'),

-- 5 ------------------------------------------------------------------
($t$FAQ : facturation des clients et relances$t$,
$t$Quel est le délai de paiement accordé aux clients ?
30 jours à compter de la date de la facture.

Faut-il demander un acompte ?
Oui : un acompte de 30 % est demandé à la signature de toute mission de plus de 1 000 €.

Un client n'a pas payé, que faire ?
- 7 jours après l'échéance : envoyer un e-mail de relance aimable avec la facture en pièce jointe.
- 15 jours après l'échéance : appeler le client.
- 30 jours après l'échéance : envoyer une lettre de relance officielle et prévenir le responsable de pôle, qui décide de la suite.

Comment corriger une facture déjà envoyée ?
On ne modifie jamais une facture envoyée. On crée un avoir (facture négative) puis une nouvelle facture correcte.

Qui envoie les factures ?
L'équipe administrative, le 1er jour ouvré de chaque mois, à partir des missions déclarées par les consultants.$t$,
'faq', 'verifie', null, null, date '2026-03-11'),

-- 6 ------------------------------------------------------------------
($t$Compte rendu : réunion de lancement avec la Boulangerie Martin$t$,
$t$Date : 8 octobre 2026. Lieu : à la boulangerie.
Participants : Hélène Martin (gérante), Paul Martin (boulanger), Camille Dufresne (consultante NexaWorks).

Contexte : la Boulangerie Martin, 4 salariés, souhaite moderniser sa vente et réduire le gaspillage de pain en fin de journée.

Objectifs fixés :
1. Mettre en place la commande en ligne avec retrait en boutique (« click and collect ») avant le 15 décembre 2026.
2. Réduire de 15 % les invendus en six mois, grâce à un suivi quotidien des ventes.

Budget validé : 4 500 € pour l'ensemble de l'accompagnement, acompte de 30 % versé à la signature.

Décisions : Camille compare trois outils de commande en ligne adaptés aux commerces de bouche. Paul note chaque soir les invendus dans un tableau partagé.

Prochaine étape : rendez-vous le 22 octobre 2026 pour choisir l'outil.$t$,
'compte_rendu', 'verifie', 'Boulangerie Martin', 'artisans', date '2026-10-08'),

-- 7 ------------------------------------------------------------------
($t$Fiche client : Studio Pixel$t$,
$t$Client : Studio Pixel, agence de création de sites web.
Ville : Lyon. Taille : 6 personnes.
Dirigeant : Karim Benali.
Client depuis : janvier 2026. Consultant référent : Thomas Girard.

Besoins :
- Structurer la facturation : beaucoup de retards de paiement de leurs propres clients.
- Recruter des freelances pour les périodes chargées sans perdre en qualité.

Particularités à connaître :
- Karim Benali préfère les rendez-vous en visio, le mardi matin. Il répond peu au téléphone, privilégier l'e-mail.
- L'agence ferme trois semaines en août.

Historique : diagnostic réalisé en février 2026, accompagnement de 6 mois signé en mars 2026, renouvelé en septembre.$t$,
'fiche_client', 'verifie', 'Studio Pixel', 'numérique', date '2026-09-18'),

-- 8 ------------------------------------------------------------------
($t$Fiche client : Le Petit Comptoir$t$,
$t$Client : Le Petit Comptoir, restaurant traditionnel de 40 couverts.
Ville : Nantes. Taille : 7 salariés.
Gérante : Sophie Lambert.
Consultante référente : Camille Dufresne.

Besoins :
- Simplifier les plannings du personnel, aujourd'hui faits à la main chaque semaine.
- Préparer l'ouverture d'une terrasse au printemps 2027 (démarches, recrutement d'un extra).

Particularités : le restaurant est fermé le lundi. Joindre la gérante entre 15 h et 17 h, en dehors des services.

Prochaine étape : test d'un outil de planning pendant un mois à partir de janvier 2027.$t$,
'fiche_client', 'non_verifie', 'Le Petit Comptoir', 'restauration', date '2026-11-25'),

-- 9 ------------------------------------------------------------------
($t$Fiche projet : devis en 24 heures pour Plomberie Roux$t$,
$t$Client : Plomberie Roux, artisan plombier, 3 salariés.
Chef de projet NexaWorks : Thomas Girard.

Problème : les devis sont rédigés le soir, à la main, et partent en moyenne 5 jours après la visite. Des clients choisissent un concurrent plus rapide.

Objectif : envoyer chaque devis en moins de 24 heures après la visite.

Plan en trois phases :
1. Septembre 2026 : création d'une bibliothèque de prix (pièces et main-d'œuvre). Terminé.
2. Octobre-novembre 2026 : choix et installation d'un logiciel de devis sur tablette. Terminé.
3. Décembre 2026 - janvier 2027 : formation de l'équipe et suivi des délais. En cours.

Budget : 3 200 €.
Résultat à mi-parcours : délai moyen passé de 5 jours à 2 jours. L'objectif de 24 heures n'est pas encore atteint.$t$,
'fiche_projet', 'verifie', 'Plomberie Roux', 'artisans', date '2026-12-10'),

-- 10 -----------------------------------------------------------------
($t$Modèle : compte rendu de réunion client$t$,
$t$Utiliser ce modèle pour tout compte rendu de réunion avec un client, puis l'ajouter dans NexaMind avec le type « Compte rendu ».

Titre : Compte rendu : [type de réunion] avec [nom du client]
Date et lieu :
Participants : (nom et rôle de chacun)
Contexte : (en deux ou trois phrases, la situation du client)
Points abordés : (liste)
Décisions prises : (qui fait quoi)
Budget ou chiffres importants :
Prochaine étape : (date du prochain rendez-vous et ce qui y sera fait)

Règle : envoyer le compte rendu au client dans les 48 heures suivant la réunion.$t$,
'modele', 'verifie', null, null, date '2026-02-01'),

-- 11 -----------------------------------------------------------------
($t$Gérer une réclamation client$t$,
$t$Cette procédure s'applique quand un client se plaint d'une prestation de NexaWorks.

1. Accuser réception : répondre au client dans les 24 heures, même si la solution n'est pas encore trouvée. Le remercier et lui dire qui s'occupe de sa demande.
2. Enregistrer la réclamation : la noter dans la fiche client sur NexaMind, avec la date et le problème décrit.
3. Chercher une solution : l'équipe support et le consultant référent proposent une solution sous 5 jours ouvrés.
4. Escalade : si le client n'est pas satisfait, le responsable de pôle reprend le dossier.
5. Geste commercial : une remise de 10 % maximum sur la prochaine facture peut être accordée, uniquement avec l'accord du responsable de pôle.

Ce document est en cours de relecture par l'équipe support.$t$,
'procedure', 'non_verifie', null, null, date '2026-12-01'),

-- 12 -----------------------------------------------------------------
($t$Compte rendu : atelier vitrine avec l'Épicerie Lou$t$,
$t$Date : 19 novembre 2026. Lieu : visio.
Participants : Lou Garnier (gérante de l'Épicerie Lou), Thomas Girard (consultant NexaWorks).

Contexte : épicerie fine de quartier, 2 salariés. La gérante veut attirer une clientèle plus jeune.

Points abordés : refonte de la vitrine selon les saisons, création d'un compte sur les réseaux sociaux avec une publication par semaine, organisation d'une dégustation mensuelle le samedi.

Décisions : Lou prépare un calendrier des produits de saison. Thomas envoie trois exemples de vitrines réussies.

Prochaine étape : point le 10 décembre 2026 pour lancer la première dégustation.$t$,
'compte_rendu', 'non_verifie', 'Épicerie Lou', 'commerce', date '2026-11-19'),

-- 13 : archivé, remplacé par le document 1. L'assistant ne doit pas l'utiliser.
($t$Note de frais (ancienne version 2024)$t$,
$t$Ancienne procédure, remplacée en septembre 2026.

Les notes de frais devaient être déclarées dans les 60 jours. Les déplacements en voiture personnelle étaient remboursés 0,35 € par kilomètre. Les repas étaient remboursés jusqu'à 15 € par personne.$t$,
'procedure', 'archive', null, null, date '2024-01-10')

) as d(titre, contenu, type, statut, client, secteur, cree_le);


-- ---------------------------------------------------------------------
-- 3. Tags de chaque document
-- ---------------------------------------------------------------------
insert into public.documents_tags (id_document, id_tag)
select d.id, t.id
from (values
  ('Note de frais : se faire rembourser ses dépenses professionnelles', 'RH'),
  ('Note de frais : se faire rembourser ses dépenses professionnelles', 'frais'),
  ('Accompagner un nouvel indépendant : les étapes', 'onboarding'),
  ('Accompagner un nouvel indépendant : les étapes', 'méthode'),
  ('Arrivée d''un nouveau salarié : les premières semaines', 'RH'),
  ('Arrivée d''un nouveau salarié : les premières semaines', 'onboarding'),
  ('FAQ : congés et télétravail', 'RH'),
  ('FAQ : facturation des clients et relances', 'facturation'),
  ('Compte rendu : réunion de lancement avec la Boulangerie Martin', 'client'),
  ('Compte rendu : réunion de lancement avec la Boulangerie Martin', 'projet'),
  ('Fiche client : Studio Pixel', 'client'),
  ('Fiche client : Le Petit Comptoir', 'client'),
  ('Fiche projet : devis en 24 heures pour Plomberie Roux', 'projet'),
  ('Fiche projet : devis en 24 heures pour Plomberie Roux', 'client'),
  ('Modèle : compte rendu de réunion client', 'modèle'),
  ('Gérer une réclamation client', 'support'),
  ('Compte rendu : atelier vitrine avec l''Épicerie Lou', 'client'),
  ('Note de frais (ancienne version 2024)', 'RH'),
  ('Note de frais (ancienne version 2024)', 'frais')
) as l(titre, tag)
join public.documents d on d.titre = l.titre
join public.tags t on t.nom = l.tag
on conflict do nothing;


-- Vérification : doit afficher 13 documents.
select type, statut, titre from public.documents order by type, titre;
