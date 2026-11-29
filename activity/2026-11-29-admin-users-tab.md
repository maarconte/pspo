---
health: onTrack
---

# Activité — 29 novembre 2026 (suite)

## Admin > Users (STU-33)

- La page Manage users passe à l'adresse `/admin/users` et devient accessible aux Teachers (elle était réservée aux Developers).
- Elle est découpée en deux onglets :
  - **Users** (Teachers et Developers) : uniquement les comptes User, avec le nom, l'email, la date de création, la dernière activité, le nombre de quiz réalisés (détail par module au survol) et une mini-courbe des quiz réalisés par semaine sur les 4 dernières semaines. Le tableau est trié par défaut sur les comptes actifs le plus récemment.
  - **Roles** (Developers seulement) : l'ancien tableau de gestion des rôles, sans changement.
- Un clic sur le nom, l'email ou la ligne ouvre le profil de l'utilisateur, en lecture seule : nom et email non modifiables, pas de suppression de quiz ni de favoris.
- L'icône de suppression ouvre une confirmation (« Cancel » / « Delete ») avant de supprimer le compte et toutes ses données. Les Teachers ne peuvent supprimer que des comptes User.

## Points ouverts

- Les Cloud Functions doivent être redéployées pour que les noms, la dernière activité et la suppression par les Teachers fonctionnent.
- Le graphique d'activité de la page Admin ne compte que les quiz de l'environnement courant ; les quiz déjà enregistrés n'indiquent pas d'environnement et sont considérés comme prod, donc le graphique est vide en local.
