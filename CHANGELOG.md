# Changelog

Toutes les évolutions notables du projet sont documentées ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

## [2.13.0] - 2026-12-04

### Ajouté

- Profil, onglets par module : un onglet « All » réunit tous les modules (nombre total de sessions, temps total passé, certifications obtenues), puis un onglet par module avec ses statistiques, sa progression, ses favoris et ses erreurs.
- Bloc « My Modules » sur l'onglet « All » du profil (STU-36) : chaque module dont l'utilisateur a terminé au moins un quiz, avec un statut modifiable (« Take later », « In progress » par défaut, « Certified » si la certification a été déclarée) et une suppression après confirmation. Un module supprimé réapparaît dès le quiz suivant de ce module.
- Admin > ROTI, vue « All modules » (STU-37) : une infobulle sur chaque note de la répartition indique comment elle se répartit entre les modules.
- Page Admin : bouton « ROTI » vers les statistiques ROTI.
- Admin > Users : bouton « Back » vers la page Admin.

### Modifié

- Page Admin (STU-35) : les trois indicateurs sont dans l'ordre Modules, Questions, Users ; toute la carte est cliquable et une flèche remplace le crayon.
- Graphique des quiz terminés (STU-38) : vue « Quarter » par défaut, et fenêtres glissantes jusqu'à aujourd'hui (30 derniers jours, 13 dernières semaines, 12 derniers mois) au lieu du mois, du trimestre ou de l'année calendaire.
- Le lien « Manage users » est retiré de l'en-tête : Admin > Users s'ouvre depuis la page Admin.
- Le bouton de recherche des questions en double est masqué temporairement sur la page d'édition des questions.

## [2.12.0] - 2026-11-30

### Ajouté

- Page Admin générale `/admin` (STU-28) : indicateurs Questions, Users et Modules, graphique des quiz terminés par mois, trimestre ou année, et bloc du message d'info. L'édition des questions passe à `/admin/questions`.
- Message d'info (STU-23, STU-24, STU-25) : édition du titre et du message, publication / dépublication (dépublication automatique au bout de 30 jours) et ciblage (« Everyone », « Connected users » ou « Visitors »). Le message s'affiche en pop-up sur la page d'accueil, une seule fois par version. L'ancienne pop-up « Did you know? » est supprimée.
- Admin > Users (STU-33), à l'adresse `/admin/users`, ouverte aux Teachers :
  - un onglet **Users** avec la dernière activité, le nombre de quiz réalisés et une mini-courbe des quiz par semaine ; un clic ouvre le profil de l'utilisateur en lecture seule ;
  - un onglet **Roles**, réservé aux Developers, avec la gestion des rôles.
- Email « décrochage / certifié ? » (STU-31) : après 15, 30 puis 45 jours d'inactivité, un email propose à l'utilisateur de déclarer sa certification depuis une page dédiée, sans connexion. Les certifications apparaissent dans une colonne « Certified » de Admin > Users.
- Tableau « My Quizzes » sur le profil (STU-30) : un onglet par module, avec les colonnes de l'ancien tableau des sessions. Un clic sur un quiz ouvre sa revue (réponses, corrections, feedback), avec un bouton « Back » qui ramène au tableau.
- Export PDF d'un quiz (STU-32) : téléchargement direct d'un PDF (score, score par domaine, questions avec corrections) depuis la page de résultat, la revue d'un quiz ou le tableau « My Quizzes ».
- Modèle Excel pour importer des questions, téléchargeable depuis la page d'édition des questions et la page des modules (avec les domaines du module en liste déroulante). L'import accepte maintenant les fichiers Excel (.xlsx) en plus du CSV.

### Modifié

- Libellés des rôles : « Client » devient « User » et « Administrator » devient « Teacher ».
- Les quiz enregistrés indiquent leur environnement (dev / prod), et les statistiques admin ne comptent que les comptes User.
- Les Cloud Functions passent à Node.js 22.

## [2.11.1] - 2026-11-22

### Corrigé

- Renommer un module dans l'administration ne fait plus disparaître ses questions : leur étiquette de module (`type`) est désormais réécrite avec le nouveau titre. Les questions sont migrées avant l'enregistrement du titre, ce qui permet de réessayer en cas d'échec. Les questions déjà orphelines (module renommé avant ce correctif) ne sont pas récupérées automatiquement.

### Ajouté

- Contrôle d'unicité du titre d'un module à la création et au renommage (comparaison sans tenir compte de la casse ni des espaces autour) : un titre déjà utilisé est refusé avec un message sous le champ Titre, sans rien modifier.

## [2.11.0] - 2026-11-22

### Ajouté

- ROTI (Return On Time Invested) :
  - Pop-up de fin de quiz (THA-267) : à la sortie d'un quiz terminé (ou au restart), une jauge colorée de 1 à 5 (du rouge au vert) permet de noter son apprentissage, avec un commentaire facultatif pour les notes ≤ 3. La note est rattachée au module du quiz.
  - Page dédiée `/roti` (THA-268), accessible à tous et depuis le footer : explication du ROTI et vote. Elle est en anglais par défaut, avec un sélecteur English / Français (seule page de l'app à proposer deux langues).
  - Page d'administration `/admin/roti` (THA-269), réservée aux admins et devs et accessible depuis le header : nombre de notes, moyenne, répartition par note, derniers commentaires et filtre par module.
  - Limite d'une note par mois et par utilisateur (les admins et devs en sont exemptés). Pour un utilisateur connecté, elle est imposée par les règles Firestore ; pour un visiteur anonyme, elle repose sur le navigateur (contournable).
  - Collections `roti` (production) et `roti_dev` (`npm run dev`), comme pour les questions et les modules, avec leurs règles Firestore.

### Modifié

- CLAUDE.md : l'application est en anglais par défaut.

## [2.10.1] - 2026-10-09

### Corrigé

- La détection des doublons dans l'administration ne considère plus comme doublons des questions au titre identique qui figurent dans deux modules différents ; seuls les doublons au sein d'un même module sont signalés.

### Modifié

- Réorganisation des modèles CSV d'import en sous-dossiers par formation (PSM_AI, PSPO, PSPO_AI, SAFe_POPM, SAFe_SMTC, SAFe_Teams) et mise en forme homogène des fichiers.

## [2.10.0] - 2026-10-08

### Ajouté

- Pièce jointe image dans la discussion d'un ticket (THA-605) : un bouton permet de joindre une image (max 5 Mo) à un message, avec aperçu avant envoi. L'image s'affiche dans la bulle du message et peut être envoyée seule. Les images des messages sont supprimées avec le ticket, et l'email de notification indique « Image jointe » quand le message n'a pas de texte.

## [2.9.0] - 2026-10-08

### Ajouté

- Feedback par réponse : chaque réponse possible d'une question peut avoir sa propre explication, saisie dans l'éditeur de question (éditeur de texte riche, repliable). En mode correction, une icône d'info à côté de la réponse déplie l'explication, affichée en vert pour une bonne réponse.
- Réordonnancement des modules par glisser-déposer dans l'administration (`@dnd-kit`), l'ordre étant conservé.
- Les commentaires de signalement d'une question affichent leur date de création dans la carte question.

### Modifié

- Le feedback général d'une question est désormais saisi avec l'éditeur de texte riche et partage le composant `FeedbackBox` avec le feedback par réponse.
- Refonte de l'interface de la modale d'édition de question (réponses, suppression d'une réponse depuis son titre) et nouvelle feuille de style de la page d'accueil.

## [2.8.1] - 2026-10-08

### Modifié

- Les onglets latéraux Co-op, Docs et Links ont tous la même hauteur (100 px), sont espacés de façon identique (16 px) et forment un groupe centré verticalement sur l'écran.
- L'onglet « Liens utiles » est renommé « Links » dans l'interface.

## [2.8.0] - 2026-10-08

### Ajouté

- Notifications par email pour les tickets de bug : l'auteur est prévenu quand le statut de son ticket change (sauf s'il l'a changé lui-même) et quand une réponse lui est envoyée. Nouvelles Cloud Functions `onTicketStatusChanged` et `onTicketMessageCreated`, et champ `updatedBy` enregistré à chaque modification d'un ticket.
- Spinner d'affichage de la capture d'écran d'un ticket pendant son chargement.
- Séparation des modules production / développement : collection `modules_dev` utilisée par `npm run dev` (surchargeable via `VITE_FIREBASE_MODULES_COLLECTION`), règles Firestore associées et script `scripts/copy-modules-to-dev.mjs` pour copier les modules de prod.

### Modifié

- La sélection du module sur la page d'accueil utilise désormais un menu déroulant (`Select`) au lieu d'un contrôle segmenté.
- La session de connexion est conservée entre les onglets et à la fermeture du navigateur (persistance locale), pour qu'un lien externe, comme celui d'un email de notification, arrive sur un utilisateur déjà connecté. La déconnexion après 30 minutes d'inactivité reste active.

### Corrigé

- L'envoi d'une capture d'écran de ticket est annulé au bout de 30 secondes avec un message explicite (un VPN ou un proxy d'entreprise peut bloquer Firebase Storage), au lieu de rester sur « Envoi en cours… ». Un message s'affiche aussi quand une capture ne peut pas être chargée.

## [2.7.0] - 2026-10-06

### Ajouté

- Links par module (THA-596) : un éditeur de texte riche (gras, italique, listes, liens) dans la modale « Edit module », sous le support de cours PDF. Si le champ est renseigné, un onglet « Links » apparaît sur le côté pendant le choix du module et le parcours d'examen ; il déplie un volet affichant le texte mis en forme, les liens s'ouvrant dans un nouvel onglet. Champ vide = pas d'onglet.

## [2.6.0] - 2026-10-06

### Modifié

- L'ordre des réponses possibles est désormais mélangé aléatoirement à chaque session : une même question n'affiche plus ses réponses dans le même ordre d'une session à l'autre. Les bonnes réponses et les explications restent correctement associées.

## [2.5.1] - 2026-09-14

### Corrigé

- Le temps de réponse par question continuait de s'accumuler pendant une pause du quiz (pause manuelle ou popup "Temps écoulé"), ce qui pouvait faire dépasser au "Total Time" final la durée configurée sur le module.

## [2.5.0] - 2026-09-14

### Modifié

- Le quiz applique désormais la configuration du module sélectionné (nombre de questions, durée, seuil de réussite) au lieu de valeurs fixes (80 questions / 60 min / 85 %).

## [2.4.0] - 2026-09-13

### Ajouté

- Épic Admin Modules : activation/désactivation, suppression restreinte aux modules vides, blocage de suppression avec popup explicatif, compteur de questions liées, règles Storage pour les PDF de module.
- Table des questions filtrable par module et import/ajout de questions ciblé par module (au lieu d'un type par ligne CSV).
- Détection des doublons à l'import CSV, modale de prévisualisation, nouveaux templates d'import.

### Sécurité

- Durcissement du `.gitignore` (arrêt du tracking de `dist/`) et `npm audit fix`.
