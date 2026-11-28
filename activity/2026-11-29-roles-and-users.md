---
health: onTrack
---

# Activité — 29 novembre 2026

## Rôles

- Les rôles affichés sont renommés : « Client » devient « User », « Administrator » devient « Teacher » (« Developer » est inchangé). Seuls les libellés changent, les rôles enregistrés restent les mêmes.

## Statistiques de la page Admin

- Les comptes Teacher et Developer ne sont plus comptés : l'indicateur Users et le graphique des quiz terminés ne prennent en compte que les comptes User, pour ne pas mélanger les tests aux vraies données.

## Gestion des utilisateurs

- Nouvelle colonne « Last Active » dans Manage users : date de la dernière activité de chaque utilisateur (dernier renouvellement de session, à défaut dernière connexion), triable. « Never » si l'utilisateur ne s'est jamais connecté.

## Technique

- Les Cloud Functions passent à Node.js 22 : Node.js 20 n'est plus accepté par Firebase depuis le 30 octobre 2026 et bloquait tout déploiement.

## Points ouverts

- Les comptes Teacher et Developer actuels n'ont pas de profil dans la base et n'apparaissent donc pas dans Manage users ; deux anciens profils sans compte associé y figurent à leur place. Correction des données à planifier.
- Les autres Cloud Functions tournent encore sous Node.js 20 : à redéployer en Node.js 22.
