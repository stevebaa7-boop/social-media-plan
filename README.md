# DailyOps — Content Plan

Plateforme d'organisation éditoriale. Principe fondateur : **la plateforme organise, l'humain publie.**

Le document de conception de référence est [`plateforme-automatisation-posts.md`](./plateforme-automatisation-posts.md).

## Moteur de programme (V1)

La génération est déterministe et idempotente :

- **1 post le matin (9h) chaque jour** : la série hebdomadaire du jour si elle a un jour fixe, sinon une série flexible.
- **2 posts par mois et par série bimensuelle**, placés l'après-midi : 22 après-midis pour les 11 séries actuelles.
- Les séries à jour fixe restent sur leur jour.
- Un post déplacé hors de son jour fixe est renommé automatiquement `… — Special Edition` ; il reprend son nom officiel s'il revient sur son jour.
- Un thème hebdomadaire n'est rattaché à un post que si le thème a un angle pour cette série.
- Aucun contenu factice n'est injecté, aucun post n'est publié automatiquement.

Résultat : **50 à 53 posts par mois calendaire** (28 à 31 matins + 22 après-midis).

Les posts existants ne sont **jamais écrasés** : « Générer / compléter » ne remplit que les créneaux manquants. La génération automatique peut être désactivée dans **Règles**.

## Persistance et sauvegarde

Les posts, réglages, idées, récits et thèmes sont enregistrés automatiquement dans le `localStorage` du navigateur, sous la clé **`dailyops.content-plan.v1`**. L'état est restauré au rechargement ; les écritures sont regroupées après 400 ms d'inactivité et une dernière sauvegarde est tentée à la fermeture de l'onglet.

Dans **Règles → Données et sauvegarde** :

- **Backup JSON** exporte l'intégralité des données dans un fichier versionné et ré-importable.
- **Importer un backup** valide le fichier avant de remplacer l'état local ; un JSON mal formé ou une version incompatible est refusé.
- **Planning Markdown** exporte le mois affiché dans un format lisible, non ré-importable.
- **Réinitialiser** supprime la sauvegarde locale et restaure le programme initial généré.

Les données restent locales à ce navigateur : il n'y a ni compte, ni synchronisation serveur. Le backup JSON sert à les transférer ou à les sécuriser.

## Mesure d'engagement (V3)

L'onglet **Mesure** sert à exploiter les posts une fois publiés :

- **Totaux du mois** : impressions, portée, clics, commentaires, partages, sauvegardes.
- **Saisie par post** : six chiffres constatés + un champ « Enseignement ». Les métriques sont enregistrées avec le post et suivent la persistance / le backup JSON.
- **Comparaison matin vs après-midi** : impressions et interactions moyennes, taux d'engagement, nombre de posts mesurés.
- **Comparaison par série** : impressions moyennes, meilleures séries en premier.
- **Enseignements automatiques** : différences entre créneaux et taux d'engagement, toujours accompagnés de la taille d'échantillon (avertissement sous 5 posts par créneau).

Règles de rigueur : la saisie est **manuelle et post-publication**, toutes plateformes confondues. Un post n'est compté comme mesuré que si au moins un chiffre est supérieur à 0 ; rien n'est estimé, extrapolé ni inventé. Sans saisie, les comparaisons restent vides. L'écran **Roadmap** affiche les totaux réels du mois et ouvre directement la Mesure.

## Suggestions d'idées (V4)

L'onglet **Bibliothèque → Suggestions** propose des pistes éditoriales dérivées exclusivement de tes données :

- **Idées en réserve** actives et jamais planifiées.
- **Récits terrain** jamais rattachés à un post ; les récits validés sont prioritaires, ceux marqués « À valider » sont déprioritisés et affichent un avertissement.
- **Angles de thèmes hebdomadaires** jamais planifiés, avec la semaine concernée ; les semaines passées sont déprioritisées.

Chaque carte affiche la **source**, la **série pressentie** et la **raison** de la suggestion. Les titres et descriptions sont copiés tels quels depuis la source : aucun sujet n'est inventé et rien n'est planifié automatiquement. Les idées, récits ou angles déjà utilisés sont exclus, les titres en double sont dédupliqués.

Actions : **Ajouter aux idées** crée une idée dans la bibliothèque (et retire la suggestion), **Ignorer** masque la suggestion de façon persistante (sauvegardée dans le localStorage et le backup JSON), **Réafficher les ignorées** les restaure. Les anciens backups sans ce champ restent compatibles.

## Édition et planning (V5)

- **Bibliothèque → Idées** : créer une idée (titre, description, série pressentie), la modifier, l'archiver puis la restaurer. Les changements alimentent directement le moteur de suggestions.
- **Séries** : « Modifier » permet de changer le nom, le jour fixe (ou flexible), la fréquence (hebdomadaire / 2× par mois) et de mettre une série en pause. Les posts déjà générés ne sont ni déplacés ni supprimés : la nouvelle règle s'applique à la prochaine génération.
- **Planning** : chaque post se glisse vers un autre créneau (matin ou après-midi). Le créneau occupé est échangé, et le renommage « Special Edition » hors jour fixe reste automatique. Un simple clic ouvre toujours la rédaction.

Toutes ces modifications sont persistées comme le reste de l'état.

## Règles et brouillons (V6)

- **Règles → Règles de rédaction** : les longueurs cibles LinkedIn, Facebook et X sont modifiables (min/max entiers, validation). Elles pilotent les compteurs de l'éditeur. Chaque changement crée une entrée d'historique (champ, ancienne valeur, nouvelle valeur, raison, date), conservée dans le backup. Les fréquences et jours fixes se règlent dans l'écran Séries depuis la V5.
- **Éditeur → Versions** : chaque plateforme dispose de versions nommées (20 maximum). « Enregistrer » fige le texte actuel, « Charger » remplace le texte par la version choisie, « Supprimer » retire une version. Les textes actifs restent inchangés tant que tu ne charges pas une version.

Règles, historique et versions sont persistés et validés à l'import ; les backups antérieurs sans ces champs restent acceptés avec les valeurs par défaut.

## Semaine, CSV et rappel (V7)

- **Semaine** : navigation lundi–dimanche, filtre par série, filtre « À traiter », compteurs de reste à faire (non publiés, textes manquants par plateforme, visuels à valider, QA incomplet). Chaque post affiche ses compteurs LinkedIn/Facebook/X selon les règles V6 et s'ouvre en un clic.
- **Export CSV** : disponible pour la semaine filtrée et pour le mois dans **Règles → Données et sauvegarde**. Fichier Excel-friendly (BOM UTF-8, CRLF, cellules échappées), avec statuts, compteurs et métriques réelles ; les métriques non saisies restent vides. Le CSV est en lecture seule : la ré-importation reste l'apanage du backup JSON.
- **Rappel conditionnel** : l'heure est réglable dans **Règles → Règles de rédaction** (par défaut 08:50) et les changements sont tracés. Le Dashboard affiche le post de 9h à partir de cette heure s'il n'est pas marqué publié, puis signale le retard après 9h. C'est un rappel **dans l'app uniquement** : aucune notification externe et toujours aucune publication automatique.

## Refonte UI et médias (V8)

**Design** : palette sombre unie sans dégradés, surfaces sans lisérés décoratifs, navigation groupée (Piloter, Créer, Contrôler, Référence), dashboard recentré sur le prochain post, les chiffres utiles, la semaine et les actions. Les comparaisons de mesure sont typographiques plutôt que des graphiques.

**Aperçus live** : dans l'éditeur, l'onglet **Aperçu live** montre le post tel qu'il pourra apparaître sur LinkedIn, Facebook, X, YouTube Shorts et TikTok, avec la police choisie. Le rendu reste indicatif : chaque application conserve sa mise en page exacte.

**Vidéos courtes** : chaque post possède un volet **YouTube Shorts** et **TikTok** (légende, script/storyboard, hashtags, durée 30 à 90 s, format vertical 9:16). Le contenu est persisté avec le post ; tournage et publication restent manuels.

**Mise en forme et polices** : les zones de texte proposent gras, italique, gras italique, souligné, barré et monospace sur la sélection, via des caractères Unicode (pas de HTML/Markdown). Leur affichage varie selon les appareils et les plateformes. Cinq polices gratuites (Inter, Roboto, Montserrat, Open Sans, JetBrains Mono) sont disponibles pour les aperçus et les visuels ; elles ne prétendent pas changer la police affichée par les plateformes.

## Commandes

```bash
npm install
npm run dev            # http://localhost:5173
npm run typecheck      # TypeScript strict
npm run check:plan     # vérifie 24 mois d'invariants (jours fixes, fréquences, doublons…)
npm run check:storage  # vérifie le cycle sauvegarde/restauration et rejette les backups invalides
npm run check:engagement # vérifie les agrégations et les enseignements de la mesure
npm run check:suggestions # vérifie sources, exclusions, priorités et conversion des suggestions
npm run check:dnd    # vérifie les identifiants de glisser-déposer du planning
npm run check:rules  # vérifie les cibles de longueur et l'historique des règles
npm run check:drafts # vérifie les versions de texte par plateforme
npm run check:csv    # vérifie l'échappement et la structure de l'export CSV
npm run check:week   # vérifie les bornes de semaine et le reste à faire
npm run check:reminder # vérifie le rappel conditionnel de 9h
npm run check:media  # vérifie polices, mise en forme Unicode et vidéos courtes
npm run verify         # typecheck + tous les contrôles + build
```

## Structure

```
src/
  lib/date.ts             dates locales (YYYY-MM-DD), sans conversion UTC
  lib/generateProgram.ts  génération, trous, Special Edition
  lib/storage.ts          persistance locale versionnée et validation des backups
  lib/files.ts            téléchargement des exports dans le navigateur
  lib/exportMarkdown.ts   export lisible du planning mensuel
  lib/engagement.ts       agrégations matin/après-midi, par série, enseignements
  lib/suggestions.ts      moteur de suggestions (idées, récits, thèmes)
  lib/dnd.ts              identifiants de glisser-déposer du planning
  lib/rules.ts            règles de rédaction, validation, historique des changements
  lib/drafts.ts           versions de texte par plateforme
  lib/week.ts             semaine, reste à faire, cibles de texte
  lib/exportCsv.ts        export CSV échappé (BOM, CRLF)
  lib/reminder.ts         rappel conditionnel du post de 9h
  lib/fonts.ts            polices gratuites des aperçus
  lib/textFormat.ts       mise en forme Unicode des sélections
  lib/shorts.ts           contenus YouTube Shorts et TikTok
  views/Dashboard.tsx     dashboard repensé
  views/PostMedia.tsx     édition enrichie, aperçus live et vidéos courtes
  data/initialData.ts     18 séries, 9 récits, 5 thèmes, idées, programme initial
  store.tsx               état, génération, métriques, suggestions ignorées
  App.tsx                 dashboard, planning, bibliothèque, éditeur, QA, visuels, mesure
scripts/check-plan.ts     contrôle automatisé des invariants
scripts/check-storage.ts  contrôle de la persistance et des imports
scripts/check-engagement.ts contrôle des agrégations et des enseignements
scripts/check-suggestions.ts contrôle du moteur de suggestions
scripts/check-dnd.ts    contrôle des identifiants de glisser-déposer
scripts/check-rules.ts  contrôle des règles de rédaction
scripts/check-drafts.ts contrôle des versions de texte
scripts/check-csv.ts    contrôle de l'export CSV
scripts/check-week.ts   contrôle des semaines et du reste à faire
scripts/check-reminder.ts contrôle du rappel conditionnel
scripts/check-media.ts  contrôle des polices, du formatage et des vidéos courtes
```

## État actuel

- ✅ Génération mensuelle conforme, détection des trous, compteurs, jours fixes
- ✅ Dashboard, planning matin/après-midi, éditeur 3 plateformes, check-list QA 10 points
- ✅ 9 récits terrain (FS-08/FS-09 marqués à valider), 5 thèmes, 18 séries
- ✅ Persistance locale automatique, backup JSON, import validé, export Markdown et réinitialisation
- ✅ Mesure d'engagement : saisie post-publication, comparaisons matin/après-midi et par série, enseignements
- ✅ Suggestions traçables à partir des idées, récits et thèmes, avec ajout en un clic et ignore persistant
- ✅ Édition des idées et des séries, archivage/restauration, glisser-déposer dans le planning
- ✅ Règles de rédaction modifiables et tracées, versions de texte par plateforme
- ✅ Vue Semaine avec filtres, export CSV, rappel conditionnel avant 9h
- ✅ Refonte UI, aperçus live, YouTube Shorts/TikTok, polices gratuites et mise en forme Unicode
- ✅ Contrôles automatisés : programme, persistance, mesure, suggestions, drag & drop, règles, versions, semaine, CSV, rappel et médias

## Roadmap et limites connues

Ce qui reste à faire, volontairement listé ici :

- **Consolidation (V9)** : ré-import CSV (le JSON reste le format de backup), tests navigateur de bout en bout, notifications externes facultatives. Toujours aucune publication automatique.
- **Comparaison par format** : la mesure compare aujourd'hui les créneaux et les séries (les formats sont décrits au niveau de la série). Saisir le format exact de chaque post pour le comparer individuellement reste à faire.
- **Récits terrain** : FS-08 et FS-09 doivent être validés (faits FortiGate et Cisco FTD) avant toute publication ; les textes complets FS-01 à FS-07 restent à rédiger.
- **Visuels** : l'écran Visuels contient les briefs et prompts ; aucune génération d'image n'est intégrée, chaque visuel reste à produire et valider manuellement.
- **Publication** : volontairement manuelle (principe fondateur). Aucune intégration avec les APIs LinkedIn/Facebook/X n'est prévue à ce stade.
- **Données locales** : le `localStorage` est propre à chaque navigateur et appareil ; il n'y a ni compte ni synchronisation. Utilise le backup JSON pour transférer ou dupliquer les données.
- **Choix assumé sur décembre** : le document de conception annonçait 44 posts pour décembre 2026 (chiffre hérité du Sheet manuel). La règle cohérente « 1 matin/jour + 22 après-midis » donne 53 posts, comme janvier. C'est la règle qui a été retenue.
