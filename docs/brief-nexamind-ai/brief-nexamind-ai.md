---
title: "NexaMind AI — Note de cadrage"
template: brief
version: 1.7.0
status: final
created: "2026-12-25"
updated: "2027-01-02"
sources:
  - "Sujet du challenge NexaMind AI (NexaWorks)"
---

# NexaMind AI — Note de cadrage

## 1. Résumé

NexaWorks aide des indépendants, des petites entreprises et des équipes projet à organiser leurs activités. Au fil du temps, l'entreprise a accumulé un savoir-faire précieux, mais éparpillé dans de nombreux documents. Ses employés perdent du temps à chercher l'information, et les nouveaux arrivants mettent longtemps à devenir autonomes.

**NexaMind AI est la mémoire collective de NexaWorks.** Dans cette application web interne, les employés déposent leurs documents et posent leurs questions à un assistant IA. L'assistant répond uniquement à partir de ces documents et cite toujours ses sources. Il signale les documents non vérifiés et reconnaît quand il ne sait pas.

Le MVP vise un parcours complet et démontrable : connexion, ajout de documents, recherche, assistant avec sources, historique des conversations et espace personnel.

## 2. Problème

Les informations de NexaWorks sont dispersées : documents internes, notes de réunion, FAQ, procédures, fiches projets, comptes rendus clients, historiques de tâches.

**Le problème principal est le temps perdu à chercher une information qui existe pourtant quelque part.** Il a trois conséquences :

- **Les nouveaux arrivants mettent longtemps à devenir autonomes.** Ils ne savent ni où chercher, ni qui interroger.
- **Les réponses diffèrent selon la personne interrogée.** Chacun répond avec ce qu'il sait ou ce qu'il retrouve.
- **Des connaissances importantes restent inexploitées.** Elles existent, mais personne ne les retrouve.

## 3. Utilisateurs

**NexaMind est réservé aux employés de NexaWorks.** Les clients n'y ont pas accès : ils sont le sujet de certains documents, pas des utilisateurs.

**Hypothèse retenue :** NexaWorks est un cabinet d'accompagnement d'environ 50 personnes, avec des consultants, une équipe support et des responsables.

### Deux profils au cœur du besoin

- **Léa, nouvelle arrivante.** Elle ne connaît ni les clients ni les méthodes, et veut devenir autonome sans déranger ses collègues à chaque question : « Comment accompagne-t-on un nouvel indépendant ? »
- **Sophie, consultante expérimentée.** Elle connaît l'entreprise, mais perd du temps à retrouver une information précise : « Comment avait-on réglé le problème de facturation d'un plombier l'an dernier ? »

### Qui publie quoi

| Qui | Ce qu'il publie | Pourquoi |
|---|---|---|
| **Consultants** | Comptes rendus, fiches clients, fiches projets | Permettre à un collègue de reprendre un dossier |
| **Équipe support** | FAQ, réponses aux questions fréquentes | Donner la même réponse à tous |
| **Responsables** | Procédures, règles internes, méthodes | Harmoniser les façons de travailler |
| **Tous les employés** | Ressources, astuces, modèles | Partager leurs connaissances |

### Deux rôles

- **Membre :** il consulte tous les documents, en ajoute et modifie les siens.
- **Administrateur (référent) :** il peut aussi vérifier, modifier ou archiver tous les documents.

Le premier administrateur est nommé directement dans la base de données à l'installation. Un écran pour nommer d'autres administrateurs est prévu plus tard.

Les conversations avec l'assistant restent privées : chacun ne voit que les siennes.

## 4. Solution

### Le parcours de l'utilisateur

1. Il se connecte à son compte de façon sécurisée.
2. Il arrive sur son tableau de bord, où il consulte et ajoute des documents.
3. Il cherche un document par mots ou par filtres.
4. Il pose une question à l'assistant, qui rédige une réponse à partir des documents et cite ses sources.
5. Il retrouve ses conversations dans l'historique.
6. Depuis le menu de son avatar, il gère son espace personnel : ses informations, sa photo, son mot de passe et ses documents.

### Le rangement des documents

Chaque document comporte :

- un type : procédure, compte rendu, FAQ, fiche client, fiche projet, modèle ;
- un client, si le document en concerne un ;
- un secteur d'activité : artisans, commerce, restauration, numérique… ;
- des tags libres, par exemple « facturation » ou « urgent » ;
- une date, un auteur et un statut : « Non vérifié », « Vérifié » ou « Archivé ».

### La vérification des documents

Tout employé publie librement. Le document est « Non vérifié » jusqu'à ce qu'un administrateur le passe à « Vérifié ». Si son auteur le modifie, il repasse « Non vérifié ». L'assistant signale lorsqu'il utilise un document qui n'est pas vérifié. Il n'utilise pas les documents archivés.

### Le fonctionnement de l'assistant (RAG)

1. Le document ajouté est découpé en passages.
2. Chaque passage est transformé en vecteur, une suite de nombres qui représente son sens.
3. Quand l'utilisateur pose une question, l'application retrouve les passages dont le sens est le plus proche.
4. Ces passages sont transmis à l'IA avec la question.
5. L'IA rédige une réponse et cite les passages utilisés, avec leur document. Si aucun passage ne convient, elle indique qu'elle n'a pas trouvé l'information.

À chaque modification d'un document, il est redécoupé et l'assistant utilise la nouvelle version. Les anciens passages sont mis de côté : les anciennes réponses gardent leurs sources, marquées « Modifié depuis cette réponse ».

## 5. Ce qui le rend différent

Aujourd'hui, un collaborateur peut fouiller un dossier partagé, demander à un collègue ou interroger une IA générale, qui ne connaît pas les documents internes et peut inventer une réponse.

**L'avantage principal : NexaMind montre ses sources.** L'utilisateur peut vérifier chaque réponse. De plus :

- Il s'appuie sur les documents de l'entreprise, et non sur des connaissances générales.
- Il comprend le sens des questions. « Comment me faire rembourser un trajet ? » retrouve le document « Note de frais ».
- Il rend les réponses plus homogènes, car elles viennent des mêmes documents pour tous.

Les clients de NexaWorks en profitent aussi : réponses plus rapides, qualité de service plus régulière et meilleure continuité quand leur consultant est absent.

## 6. Périmètre

### Dans le MVP

- Création de compte et connexion, limitées aux adresses e-mail de NexaWorks (@nexaworks.fr), avec confirmation par e-mail. Pour la démonstration, une adresse de test personnelle (et ses variantes « + ») est aussi autorisée, afin de pouvoir recevoir les e-mails de confirmation
- « Mot de passe oublié » : un lien envoyé par e-mail permet d'en choisir un nouveau. Un bouton en forme d'œil affiche ou cache le mot de passe en cours de saisie
- Espace « Mon compte », ouvert depuis le menu de l'avatar : nom et photo de profil, changement de mot de passe et liste de ses documents
- Tableau de bord pour consulter et ajouter des documents
- Modification de ses documents (le document repasse « Non vérifié »)
- Ajout par texte collé, ou par fichier PDF ou Word (.docx)
- Type, client, secteur, tags, date, auteur et statut sur chaque document
- Recherche par mots et par filtres
- Assistant IA avec sources citées (RAG)
- Historique des conversations
- Vérification et archivage des documents par les administrateurs
- Jeu de documents fictifs et réalistes pour la démonstration

### Plus tard

- Historique des recherches
- Référents attribués par secteur d'activité
- Détection des doublons
- Suppression définitive d'un document et écran pour nommer des administrateurs
- Tableaux Excel, images (lecture du texte dans l'image), e-mails et connexion à Google Drive
- Accès pour d'autres entreprises, chacune dans un espace cloisonné

## 7. Choix techniques

| Besoin | Outil | Pourquoi |
|---|---|---|
| Comptes, base de données et fichiers | Supabase (dont Storage : espace privé pour les fichiers originaux, espace public pour les photos de profil) | Tout est réuni au même endroit, avec des règles d'accès aux données |
| Base vectorielle | pgvector, dans Supabase | Pas besoin d'un outil supplémentaire |
| Vecteurs | Gemini (gemini-embedding-001, 768 dimensions) | Multilingue, avec une offre gratuite |
| Rédaction des réponses | Gemini (gemini-3.5-flash-lite) | Même fournisseur que pour les vecteurs, avec une offre gratuite |
| Application web (pages et serveur) | Next.js | Plus de liberté qu'un outil clé en main ; les clés secrètes restent côté serveur |
| Lecture des PDF et Word | unpdf et mammoth | Le texte est lu sur le serveur, sans passer par un service extérieur |

**gemini-3.5-flash-lite** a été retenu pour rédiger les réponses : c'est le modèle que Google recommande aux nouveaux comptes gratuits, les autres modèles testés (gemini-2.5-flash, gemini-flash-latest) refusant la clé ou ne répondant pas.

**Confidentialité.** Pour répondre, l'application envoie des passages de documents à un service d'IA externe. Le MVP utilise donc uniquement des documents fictifs. En production, NexaWorks devrait choisir une offre IA garantissant la confidentialité de ses données.

## 8. Démarche de Vibe Coding

L'application est construite en dialoguant avec l'IA, étape par étape :

1. Cadrer le besoin et modéliser la base de données.
2. Construire une fonctionnalité à la fois : connexion, documents, assistant, puis tags, vérification et espace personnel.
3. Tester chaque fonctionnalité avant de passer à la suivante.
4. Corriger et améliorer à partir des résultats obtenus.

Un journal de bord conserve les prompts importants, les erreurs rencontrées, les corrections et les choix effectués.

## 9. Critères de réussite

1. **Le parcours complet fonctionne** : créer un compte, se connecter, ajouter un document, poser une question et retrouver la conversation.
2. **L'assistant répond juste** : au moins 8 bonnes réponses sur 10 questions préparées, avec le bon document cité.
3. **Il comprend le sens** : il trouve la réponse même si la question n'emploie pas les mots du document.
4. **Il reconnaît quand il ne sait pas** : à une question sans rapport avec les documents, il répond « Je n'ai pas trouvé cette information ».
5. **Il est rapide** : la réponse arrive en moins de 10 secondes.
6. **L'accès est sécurisé** : une personne non connectée ne voit aucun document, et personne ne voit les conversations d'un autre.

## 10. Risques

| Risque | Parade |
|---|---|
| L'outil reste vide, car les employés n'ajoutent pas leurs documents | Un ajout en moins d'une minute et un import des documents existants au lancement |
| Des documents sont faux ou dépassés | Date, auteur et statut visibles ; correction ou archivage par un administrateur |
| L'IA se trompe | Réponses fondées sur les documents, sources citées et tests sur 10 questions préparées |
| Des données confidentielles sont exposées | Documents fictifs dans le MVP, règles d'accès, offre IA adaptée en production |
| Le MVP est trop ambitieux | Priorité au parcours connexion, documents et assistant |
| Next.js est plus technique qu'un outil clé en main | Code généré avec l'IA, une fonctionnalité à la fois, testée avant de continuer |

## 11. Vision

Si le MVP fait ses preuves, NexaMind pourrait :

- s'ouvrir à d'autres entreprises, chacune dans son espace cloisonné ;
- se connecter aux outils existants, pour importer les documents sans effort ;
- suggérer des documents utiles, surtout aux nouveaux arrivants : « Tu suis un nouvel artisan ? Voici les 3 documents à lire. » ;
- proposer d'autres fonctions IA : résumer un document, aider à rédiger un compte rendu, reformuler un texte.
