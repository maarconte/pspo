---
health: onTrack
---

# Activité — 28 novembre 2026

## Page Admin générale

- STU-28 Page admin général : nouvelle page d'accueil admin `/admin`, accessible via l'onglet « Admin » du header
  - 3 indicateurs (Questions, Users, Modules) avec un bouton crayon dans chaque carte vers la page d'édition correspondante (Users : réservé aux devs en attendant la page Admin users de STU-27)
  - Graphique des quiz terminés, consultable par mois (par jour), trimestre (par semaine) ou année (par mois), avec navigation période précédente / suivante
  - Bloc « Info message » en lecture seule (titre, message, statut publié, cible, mention de dépublication automatique au bout de 30 jours) ; les actions arrivent avec STU-23, STU-24 et STU-25
- L'édition des questions passe à l'adresse `/admin/questions`
- Les quiz enregistrés portent désormais un champ `env` (dev / prod) : les statistiques admin ne mélangent plus les tests locaux et la production (les quiz plus anciens comptent comme production)
- Règles Firestore : les admins peuvent lire les utilisateurs et l'ensemble des quiz ; nouvelle collection `settings` / `settings_dev` pour le message d'info

Limite connue : seuls les quiz des utilisateurs connectés sont enregistrés, ceux des visiteurs ne sont pas comptés.

Prochain focus : message d'info (STU-23, STU-24, STU-25) et suivi des participants (STU-27).
