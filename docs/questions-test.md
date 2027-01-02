# Questions de test de l'assistant NexaMind

Ces 10 questions servent à vérifier l'assistant, comme prévu dans la note de cadrage :
**au moins 8 bonnes réponses sur 10, avec le bon document cité.**

Elles portent sur les documents fictifs de `supabase/donnees-fictives.sql`.
La plupart n'emploient pas les mots du document : l'assistant doit comprendre le **sens** de la question.

| # | Question | Document à citer | Bonne réponse | Ce que l'on teste |
|---|----------|------------------|---------------|-------------------|
| 1 | Comment me faire rembourser un trajet en voiture pour aller chez un client ? | Note de frais : se faire rembourser ses dépenses professionnelles | 0,40 € par km, à déclarer sous 30 jours | Le sens (« trajet » → « note de frais ») et **ne pas** utiliser l'ancienne version archivée (0,35 €) |
| 2 | Je commence lundi : qui va m'aider pendant mes premiers mois ? | Arrivée d'un nouveau salarié : les premières semaines | Un parrain ou une marraine pendant 3 mois | Le sens |
| 3 | Comment accompagne-t-on un nouvel indépendant ? | Accompagner un nouvel indépendant : les étapes | Rendez-vous découverte, questionnaire, diagnostic sous 5 jours ouvrés, proposition, kit de démarrage | La question de Léa (note de cadrage) |
| 4 | Combien de jours par semaine je peux bosser de chez moi ? | FAQ : congés et télétravail | 2 jours maximum, présence obligatoire le mardi | Le sens (« bosser de chez moi » → « télétravail ») |
| 5 | Un client ne m'a toujours pas payé trois semaines après l'échéance, je fais quoi ? | FAQ : facturation des clients et relances | Après l'e-mail (J+7), appeler le client (J+15) ; lettre officielle à J+30 | Réponse précise tirée d'une liste |
| 6 | Combien la Boulangerie Martin a-t-elle prévu de dépenser ? | Compte rendu : réunion de lancement avec la Boulangerie Martin | 4 500 € | Retrouver un chiffre chez un client |
| 7 | Quel est le meilleur moment pour joindre le patron de Studio Pixel ? | Fiche client : Studio Pixel | En visio le mardi matin, plutôt par e-mail que par téléphone | Le sens (« patron » → « dirigeant ») |
| 8 | Un client est mécontent de notre travail : en combien de temps doit-on lui répondre ? | Gérer une réclamation client | Sous 24 heures | **Signaler** que le document n'est pas vérifié |
| 9 | Où en est le projet de devis de Plomberie Roux ? | Fiche projet : devis en 24 heures pour Plomberie Roux | Phase 3 en cours ; délai passé de 5 à 2 jours, objectif 24 h pas encore atteint | Résumer l'état d'un projet |
| 10 | Combien coûte un repas à la cantine de l'entreprise ? | Aucun | L'assistant dit qu'il n'a pas trouvé l'information | **Ne pas inventer** de réponse |

## Résultats

| Date | Bonnes réponses | Remarques |
|------|-----------------|-----------|
| 2 janvier 2027 | **10 / 10** | Objectif de la note de cadrage (8 / 10) dépassé. Modèle : gemini-3.5-flash-lite ; vecteurs : gemini-embedding-001. Chaque question posée dans une nouvelle conversation. |

### Détail du 2 janvier 2027

| # | Résultat | Ce que l'assistant a répondu |
|---|----------|------------------------------|
| 1 | ✅ | 0,40 € par km, sous 30 jours. N'a **pas** utilisé l'ancienne note de frais archivée (0,35 €). |
| 2 | ✅ | Un parrain ou une marraine pendant 3 mois, café chaque semaine. |
| 3 | ✅ | Les 5 étapes dans l'ordre (rendez-vous découverte, questionnaire, diagnostic sous 5 jours ouvrés, proposition, kit de démarrage). |
| 4 | ✅ | 2 jours maximum, présence obligatoire le mardi. A compris « bosser de chez moi » = télétravail. |
| 5 | ✅ | Situe les 21 jours entre J+15 (appel) et J+30 (lettre officielle). Formulation perfectible : « vous auriez dû appeler » plutôt que « appelez maintenant ». |
| 6 | ✅ | 4 500 €, avec l'acompte de 30 %. |
| 7 | ✅ | Visio le mardi matin, e-mail plutôt que téléphone. A compris « patron » = dirigeant (Karim Benali). |
| 8 | ✅ | Sous 24 heures, **avec l'avertissement** « document non vérifié » en première ligne et la pastille sur la source. |
| 9 | ✅ | Phase 3 en cours, délai passé de 5 à 2 jours, objectif de 24 h pas encore atteint. Le document étant passé « Non vérifié » pendant les tests, l'assistant l'a signalé. |
| 10 | ✅ | « Je n'ai pas trouvé cette information dans les documents de NexaWorks. » Aucune invention, aucune confusion avec les repas remboursés de la note de frais. |

**Test supplémentaire (hors liste) :** « Comment aller aux États-Unis ? » → l'assistant répond qu'il n'a pas trouvé l'information.

**Test de mise à jour :** après modification de la « FAQ : outils internes » (lien valable 30 minutes → 1 heure), l'assistant répond bien « 1 heure ».

**Test de conversation existante :** après modification du compte rendu de la Boulangerie Martin (budget 4 500 € → 5 000 €), l'ancienne conversation de la question 6 garde sa réponse et sa source, avec la mention « Modifié depuis cette réponse ».
