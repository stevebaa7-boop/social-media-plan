# Plateforme DailyOps — Organiser l'automatisation des posts, garder la main sur la publication

> Document de conception — 29 novembre 2026
> Principe fondateur : **la plateforme organise, l'humain publie.** Rien n'est publié sans Steve. L'automatisation prépare, rappelle, compte et range. La publication reste un geste manuel, conscient, sur chaque plateforme.

---

## 1. Pourquoi une plateforme, et pas juste le Sheet ?

Le Google Sheet actuel fait bien son travail : il planifie, il compte, il vérifie. Mais il a des limites que Steve a déjà rencontrées :

- Les formules cassent ou se décalent quand on ajoute des lignes.
- Le Dashboard est un miroir : on ne peut pas agir dessus, il faut aller dans l'onglet.
- Les idées, les récits terrain, les thèmes et les posts vivent dans des onglets séparés, sans lien vivant entre eux.
- Chaque mois, il faut reconstruire le programme à la main pour respecter les fréquences des séries.
- La mise en forme (couleurs, boutons, calendriers) demande un travail manuel à chaque fois.

La plateforme garde tout ce qui marche dans le Sheet, et elle enlève le travail répétitif. Elle ne remplace pas le jugement de Steve : elle le sert.

---

## 2. Les règles de la maison (non négociables)

Ces règles viennent du travail fait sur le Sheet, elles sont le socle de la plateforme :

1. **Publication manuelle uniquement.** Aucun post ne part tout seul. La plateforme prépare le brouillon, l'humain clique sur Publier.
2. **Tout post est un brouillon jusqu'à validation.** Statuts : Idée → Brouillon → Prêt → Programmé → Publié. On ne passe à Prêt que quand texte, visuel, liens, hashtags et vérification factuelle sont validés.
3. **Un post par jour à 9h, un deuxième l'après-midi si besoin.** Le créneau du matin est l'ancre. L'après-midi absorbe les chevauchements.
4. **Les séries à jour fixe restent sur leur jour.** Root Cause Monday le lundi, Network Deep Dive le mardi, DailyOps Minute le mercredi, Incident Breakdown le jeudi, Firewall Friday le vendredi, Week in Review le samedi. Hors jour, on enlève le jour du nom : « Root Cause — Special Edition », « Firewall — Special Edition ».
5. **Fréquences respectées.** 7 séries hebdomadaires, 11 séries 2 fois par mois. Total théorique : 50 emplacements par mois (4 semaines). Un vrai mois calendaire donne 50 à 53 selon les 5e vendredis, samedis et dimanches. 50 est un plafond théorique, pas un objectif à remplir coûte que coûte.
6. **Anglais par défaut, résumé français en premier commentaire.** Posts en anglais, avec un résumé français en premier commentaire sur Facebook et LinkedIn.
7. **Longueurs par plateforme.** LinkedIn : texte long et développé (850 à 1 100 caractères, ce qui s'est passé, puis la leçon, puis la question). X : 280 caractères par post, thread de 2 à 3 posts, une idée par post. Facebook : court et direct.
8. **Charte visuelle.** Fond #0A1128 par défaut, #111C44 en variante nuit, blanc avec texte sombre, teal #2BD9C5 en accent. Labels en teal, blanc ou gris-bleu #94A3B8 uniquement. Exception : rouge atténué et ambre réservés aux signaux d'alerte et de trafic refusé. Visuel carré 1080x1080. Logo jamais dominant, jamais redessiné.
9. **Signature.** « DailyOps Takeaway — Every incident teaches. Every lesson strengthens the infrastructure. » Réservée aux posts longs, surtout LinkedIn, jamais forcée sur les posts courts.
10. **Rigueur des récits terrain.** Anonymiser clients, personnes, banques, IP, noms d'hôtes, numéros de série. Séparer faits observés, hypothèses et cause confirmée. Ne jamais transformer une hypothèse en certitude. Ne pas inventer de captures, de métriques, de logos ou de configurations.
11. **Pas de remplissage artificiel.** Si une case est vide, elle reste vide. La qualité passe avant le volume.

---

## 3. Ce que la plateforme fait (et ce qu'elle ne fait pas)

### Elle fait, automatiquement

- **Générer le programme du mois.** On choisit le mois, elle place chaque série selon sa fréquence et son jour, matin et après-midi, et elle signale les trous. Comme pour janvier 2027 : 53 posts, 31 matins, 22 après-midis, 0 erreur de jour.
- **Compter en direct.** Posts planifiés, brouillons, prêts, publiés, visuels validés, séries couvertes, contrôles QA faits. Plus de formules à réparer.
- **Rappeler au bon moment.** Rappel à 8h50 avant le post de 9h, uniquement si le post du jour n'est pas encore marqué publié. Silence total si tout est publié ou si rien n'est prévu.
- **Relier les idées aux posts.** Une idée de la réserve, un récit terrain, un thème hebdomadaire : on les glisse dans une case du calendrier, la plateforme garde le lien et l'historique.
- **Vérifier la check-list QA.** 10 contrôles avant publication (faits confirmés, anonymisation, angle unique, longueurs par plateforme, visuel, commentaire FR, liens et CTA, statut final). Le compteur monte tout seul, 0 sur 10 jusqu'à 10 sur 10.
- **Adapter par plateforme.** Un même sujet, trois versions : LinkedIn développée, Facebook directe, X courte en thread. La plateforme garde les trois côte à côte, avec leurs compteurs de caractères.
- **Suivre l'engagement.** Après publication, impressions, portée, clics, commentaires, partages, sauvegardes. Comparer les formats, pas seulement les volumes. Matin contre soir.

### Elle ne fait jamais, par choix

- **Publier à la place de Steve.** Pas de publication automatique, pas de programmation automatique. Le bouton Publier appartient à l'humain.
- **Choisir le sujet à la place de Steve.** Elle propose, elle ne décide pas. Les idées viennent de Steve, de ses récits terrain, de ses produits, de ses livres.
- **Inventer du contenu.** Pas de faits inventés, pas de métriques inventées, pas de captures inventées. Si une information manque, la case reste marquée « à valider ».
- **Forcer le volume.** Si le mois a moins de sujets solides que d'emplacements, elle le dit, elle ne remplit pas.

---

## 4. Les modules

### 4.1 Tableau de bord

La vue d'arrivée, en un coup d'œil :

- Chiffres clés : planifiés, brouillons, prêts, publiés, visuels validés, séries couvertes, contrôles QA.
- Prochain post, avec son statut et son visuel.
- Points d'attention : textes à valider, logo fond sombre manquant, accès LinkedIn organisation en attente, faits FS-08 et FS-09 à valider.
- Calendrier mensuel cliquable : chaque jour montre sa ou ses publications, et un clic ouvre le détail du jour sur les trois plateformes.
- Boutons d'accès rapide vers les vues essentielles : Planning, Facebook, LinkedIn, X, Règles, Roadmap, Field Stories, Idées.

### 4.2 Planning mensuel

- Une grille par mois, avec créneau matin (9h) et après-midi.
- Chaque case : série, titre, statut, statut visuel, statut QA.
- Génération automatique du mois, puis ajustement libre : glisser une idée dans une case, déplacer un post, échanger deux jours.
- Les séries à jour fixe sont verrouillées sur leur jour. Les séries flexibles se placent où il reste de la place.
- Vue « trous » : les cases vides et les séries non couvertes depuis plus d'un mois sont signalées.

### 4.3 Séries (18)

| Série | Fréquence | Jour |
|---|---|---|
| Root Cause Monday | Chaque semaine | Lundi |
| Network Deep Dive | Chaque semaine | Mardi |
| DailyOps Minute | Chaque semaine | Mercredi |
| Incident Breakdown | Chaque semaine | Jeudi |
| Firewall Friday | Chaque semaine | Vendredi |
| Did You Know? | Chaque semaine | Flexible |
| Week in Review | Chaque semaine | Samedi |
| Tools of the Week | 2 fois par mois | Flexible |
| Cybersecurity in Operations | 2 fois par mois | Flexible |
| Infrastructure Explained | 2 fois par mois | Flexible |
| Weekly Incident | 2 fois par mois | Flexible |
| Packet of the Week | 2 fois par mois | Flexible |
| Mistakes to Avoid | 2 fois par mois | Flexible |
| Career & Operations | 2 fois par mois | Flexible |
| Sunday Ops Tip | 2 fois par mois | Dimanche, en alternance |
| Behind DailyOps | 2 fois par mois | Dimanche, en alternance |
| Operator's Library | 2 fois par mois | Flexible |
| DailyOps Products | 2 fois par mois | Flexible |

Chaque série a sa fiche : pilier, promesse éditoriale, formats privilégiés, fréquence, exemples. On peut ajouter une série, changer une fréquence, mettre une série en pause sans casser le reste.

### 4.4 Bibliothèque d'idées

Trois sources, un seul endroit :

- **Idées en réserve.** Les idées validées mais non datées (ex. « From SysAdmin to SRE in 12 months », « What on-call really teaches you »). Statut Idée, jamais programmées automatiquement.
- **Récits terrain (Field Stories).** Les 9 récits FS-01 à FS-09, avec textes LinkedIn, Facebook, X et résumé FR, direction visuelle et prompt. Chacun porte ses limites : ce qu'on ne doit pas inventer, ce qui reste à valider (FS-08 FortiGate, FS-09 Cisco FTD).
- **Thèmes hebdomadaires (Weekly Theme Engine).** Un thème par semaine (DNS, DHCP, VPN, Documentation, Rollback, NTP, MFA, Sauvegarde…), décliné en angles par série. Un thème ne se force jamais sur une série où il n'apporte rien.

### 4.5 Rédaction par plateforme

Pour chaque publication, trois versions liées :

- **LinkedIn.** Texte développé, accroche, contexte, décision, leçon, question. Compteur de caractères visible, avec l'objectif 850 à 1 100.
- **Facebook.** Version courte et directe, un angle principal, question simple en fin. Résumé français en premier commentaire.
- **X.** Thread de 2 à 3 posts, 280 caractères maximum par post, une idée par post, 1 à 2 hashtags.

La plateforme ne copie jamais le même texte partout. Elle montre les trois versions côte à côte pour vérifier qu'elles disent la même chose, chacune à sa façon.

### 4.6 Visuels (Visual System)

- 8 cas éditoriaux avec traitement recommandé, composition, prompt réutilisable et contrôle qualité : annonce de marque, incident technique, commande ou outil, récit humain, cybersécurité, réseau, carrousel pédagogique, récapitulatif hebdomadaire.
- Template validé : carré 1080x1080, fond sombre par défaut, label en 3 variantes.
- Statuts visuels : Brief prêt → Modèle validé → À refaire. Un visuel validé sert pour les trois plateformes.
- Rappel : vérifier chaque image générée (texte, commandes, absence d'identifiants sensibles). Un prompt est un brief, pas une preuve.

### 4.7 Check-list QA (Pre-Publish QA)

Les 10 contrôles, avec une liste déroulante « À faire / Fait » sur chacun :

1. Faits confirmés — séparer observé et supposé.
2. Anonymisation — ni noms, ni IP, ni numéros de série.
3. Angle unique — une seule leçon centrale.
4. LinkedIn — accroche, récit, analyse, leçon, question.
5. Facebook — court, direct, humain, pas un copier-coller de LinkedIn.
6. X — chaque post à 280 caractères maximum, thread de 2 à 3 si besoin.
7. Visuel — lisible sur mobile, exact, contraste, logo, pas de données sensibles.
8. Commentaire FR — résumé naturel, pas une traduction mécanique.
9. Liens et CTA — lien fonctionnel, un seul CTA, aucune promesse non validée.
10. Statut final — passer à « Programmé » seulement après validation du texte et du visuel.

Le compteur du tableau de bord suit l'avancement. À 10 sur 10, le post est bon à publier. À la main, par Steve.

### 4.8 Roadmap et mesure

- **Roadmap lancement** (30 nov – 13 déc 2026) et **roadmap récits terrain** (cycle suivant), côte à côte, sans s'écraser.
- **Mesure après publication.** Pour chaque post : impressions, portée, clics, commentaires, partages, sauvegardes, enseignements. Une vue compare les formats et les horaires (matin contre soir) pour décider, preuves à l'appui, si l'heure doit changer.

---

## 5. Personnalisation : plus de liberté que le Sheet

C'est la demande centrale : la plateforme organise, mais elle laisse plus de liberté et de personnalisation que le Sheet.

- **Vues personnelles.** Chacun voit ce dont il a besoin : vue calendrier, vue par série, vue par plateforme, vue « ce qui reste à faire cette semaine ».
- **Thèmes visuels.** Le thème DailyOps (bleu nuit, teal, gris-bleu) par défaut, avec la possibilité d'ajuster les accents dans la charte, sans jamais en sortir.
- **Règles modifiables.** Fréquence d'une série, heure du rappel, longueur cible LinkedIn, signature : tout est réglable, et chaque changement est tracé (qui, quand, pourquoi).
- **Champs libres.** Chaque post peut porter des notes, des liens, des sources, des idées de visuel, sans casser la structure.
- **Idées sans date.** Une idée n'est pas obligée d'avoir une date. Elle attend dans la bibliothèque jusqu'à ce que Steve la place.
- **Brouillons multiples.** Plusieurs versions d'un même texte peuvent coexister avant de choisir.
- **Export et import.** Tout s'exporte en CSV ou Markdown, tout se réimporte. Les données appartiennent à Steve, pas à la plateforme.

---

## 6. Le flux de travail, du début à la fin

1. **Capturer.** Une idée, un incident vécu, un sujet d'actualité : il entre dans la bibliothèque, sans date, avec sa série pressentie.
2. **Planifier.** En début de mois, la plateforme génère le programme selon les fréquences. Steve déplace, échange, remplace. Les séries à jour fixe ne bougent pas.
3. **Rédiger.** Pour chaque post, les trois versions par plateforme, avec les compteurs de caractères et le résumé français.
4. **Illustrer.** Brief visuel, génération, vérification. Statut visuel jusqu'à « Modèle validé ».
5. **Contrôler.** La check-list QA, 10 contrôles, jusqu'à 10 sur 10.
6. **Valider.** Steve valide le texte exact, par plateforme. Le post passe à « Prêt ».
7. **Publier, à la main.** Steve publie sur Facebook, LinkedIn et X, à 9h (et l'après-midi si deuxième post). Il marque le post « Publié » dans la plateforme.
8. **Mesurer.** Renseigner les chiffres, noter l'enseignement, comparer. Le mois suivant s'en sert.

---

## 7. Ce qui change par rapport au Sheet, concrètement

| Aujourd'hui (Sheet) | Avec la plateforme |
|---|---|
| Formules COUNTIF à réparer quand on ajoute des lignes | Compteurs automatiques, toujours justes |
| Dashboard miroir, on ne peut pas agir dessus | Dashboard cliquable, chaque chiffre mène à sa liste |
| Calendrier figé du 30 nov au 13 déc | Calendrier mensuel cliquable, tous les mois |
| Idées, récits et thèmes dans des onglets séparés | Bibliothèque unique, liée au planning |
| Programme mensuel reconstruit à la main | Génération automatique, ajustement libre |
| Mise en forme manuelle, onglet par onglet | Thème DailyOps appliqué partout, une fois |
| Rappel à créer à la main | Rappel à 8h50, seulement si le post n'est pas publié |
| Statuts en texte libre, fautes possibles | Listes déroulantes, statuts cohérents partout |

---

## 8. Intégrations possibles (sans jamais publier automatiquement)

La plateforme ne publie pas elle-même. Pour ceux qui veulent aller plus loin sans perdre la main :

- **Planificateurs natifs gratuits.** Facebook (Meta Business Suite), LinkedIn et X permettent de programmer un post à l'avance. Steve rédige, valide, programme, et la publication part à l'heure dite. La plateforme reste le lieu où tout se prépare.
- **Buffer (option légère).** Un seul endroit pour programmer sur les trois plateformes, avec un plan gratuit pour débuter. Même principe : Steve garde la main, l'outil ne fait qu'envoyer à l'heure.
- **Rappels.** Le rappel de 8h50 reste le filet de sécurité, même si un post est programmé : il confirme que tout est prêt.

Aucune de ces intégrations n'est obligatoire. Le Sheet, puis la plateforme, restent le plan. Le reste n'est qu'un envoi.

---

## 9. Roadmap de construction (proposition)

1. **V1 — Le Sheet, en mieux.** Importer le Sheet tel quel (18 séries, 44 posts de décembre, 53 de janvier, 9 récits, 5 thèmes, 10 contrôles QA). Dashboard, planning, bibliothèque, rédaction par plateforme. Rien de plus.
2. **V2 — Le programme automatique.** Génération du mois, détection des trous, rappel à 8h50 conditionnel.
3. **V3 — La mesure.** Saisie de l'engagement, comparaison matin / soir, comparaison des formats, enseignements par post.
4. **V4 — Les idées.** Suggestions à partir des récits terrain et des thèmes, sans jamais imposer un sujet.

Chaque version est utilisable seule. On ne construit la suivante que quand la précédente sert vraiment.

---

## 10. Données de départ (décembre 2026 – janvier 2027)

- **18 séries**, 7 hebdomadaires, 11 deux fois par mois.
- **Décembre 2026 : 44 publications** (30 nov – 31 déc), toutes en Brouillon, dont 14 avec textes complets (30 nov – 13 déc).
- **Janvier 2027 : 53 publications**, toutes en Brouillon, thèmes DNS, DHCP, VPN, Documentation.
- **9 récits terrain** FS-01 à FS-09, dont 2 en attente de validation des faits (FS-08 FortiGate, FS-09 Cisco FTD).
- **5 thèmes hebdomadaires** prêts (DNS, DHCP, VPN, Documentation, Rollback).
- **10 contrôles QA**, 3 plateformes (Facebook, LinkedIn, X), 1 post à 9h par jour.

---

*Ce document est une proposition de conception, pas un engagement de construction. Il décrit ce que la plateforme ferait, dans les règles que Steve a déjà validées, en gardant la publication entre ses mains.*
