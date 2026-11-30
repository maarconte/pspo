---
health: onTrack
---

# Activité — 30 novembre 2026 (suite)

## Email « décrochage / certifié ? » (STU-31)

- Chaque jour à 9h, les comptes User inactifs depuis **15 jours** reçoivent un email : « nous avons noté une longue inactivité de votre part… ou ça y est, vous êtes certifié ! », avec un bouton **« Oui je suis certifié »**.
- Sans réponse, une relance part à **J+30** puis à **J+45**, puis plus rien. L'inactivité se compte depuis la même date que la colonne Last Active ; si l'utilisateur revient, le compteur repart de zéro.
- Le bouton ouvre une page dédiée, sans besoin de se connecter (lien personnel valable 60 jours), où l'utilisateur choisit le module de sa certification. Il ne reçoit alors plus de relance.
- Les certifications déclarées apparaissent dans une nouvelle colonne **« Certified »** de Admin > Users.
- Pour ne pas envoyer d'email d'un coup à tous les comptes inactifs depuis longtemps, chaque email n'est envoyé que dans la semaine qui suit son seuil (15, 30 ou 45 jours).

## Points ouverts

- Mise en ligne : déployer le site (page de certification) et redéployer ensemble les deux Cloud Functions de la fonctionnalité avant de laisser partir les emails.
- Les comptes Teacher et Developer créés avant la création automatique des profils n'ont toujours pas de profil en base ; il est désormais créé s'ils déclarent une certification.
