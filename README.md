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

## Commandes

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # TypeScript strict
npm run check:plan    # vérifie 24 mois d'invariants (jours fixes, fréquences, doublons…)
npm run check:storage # vérifie le cycle sauvegarde/restauration et rejette les backups invalides
npm run verify        # typecheck + check:plan + check:storage + build
```

## Structure

```
src/
  lib/date.ts             dates locales (YYYY-MM-DD), sans conversion UTC
  lib/generateProgram.ts  génération, trous, Special Edition
  lib/storage.ts          persistance locale versionnée et validation des backups
  lib/files.ts            téléchargement des exports dans le navigateur
  lib/exportMarkdown.ts   export lisible du planning mensuel
  data/initialData.ts     18 séries, 9 récits, 5 thèmes, idées, programme initial
  store.tsx               état, génération automatique, déplacement/échange
  App.tsx                 dashboard, planning, bibliothèque, éditeur, QA, visuels
scripts/check-plan.ts     contrôle automatisé des invariants
scripts/check-storage.ts  contrôle de la persistance et des imports
```

## État actuel

- ✅ Génération mensuelle conforme, détection des trous, compteurs, jours fixes
- ✅ Dashboard, planning matin/après-midi, éditeur 3 plateformes, check-list QA 10 points
- ✅ 9 récits terrain (FS-08/FS-09 marqués à valider), 5 thèmes, 18 séries
- ✅ Persistance locale automatique, backup JSON, import validé, export Markdown et réinitialisation
- ✅ Contrôles automatisés : 24 mois d'invariants du programme, cycle sauvegarde/restauration

## Roadmap et limites connues

Ce qui reste à faire, volontairement listé ici :

- **Mesure d'engagement (V3)** : saisie des impressions/clics/commentaires après publication, comparaison matin vs après-midi et entre formats. Aucune donnée n'est inventée : les compteurs restent vides tant que rien n'est saisi.
- **Suggestions d'idées (V4)** : proposer des angles à partir des récits et thèmes existants, sans jamais imposer un sujet ni générer de contenu à ta place.
- **Édition des idées et des séries** : créer/modifier une idée depuis la bibliothèque, mettre une série en pause ou changer son jour fixe depuis l'écran Séries.
- **Glisser-déposer dans le planning** : le déplacement existe via l'éditeur (échange de créneau + renommage Special Edition), pas encore en drag & drop direct dans la grille.
- **Récits terrain** : FS-08 et FS-09 doivent être validés (faits FortiGate et Cisco FTD) avant toute publication ; les textes complets FS-01 à FS-07 restent à rédiger.
- **Visuels** : l'écran Visuels contient les briefs et prompts ; aucune génération d'image n'est intégrée, chaque visuel reste à produire et valider manuellement.
- **Publication** : volontairement manuelle (principe fondateur). Aucune intégration avec les APIs LinkedIn/Facebook/X n'est prévue à ce stade.
- **Données locales** : le `localStorage` est propre à chaque navigateur et appareil ; il n'y a ni compte ni synchronisation. Utilise le backup JSON pour transférer ou dupliquer les données.
- **Choix assumé sur décembre** : le document de conception annonçait 44 posts pour décembre 2026 (chiffre hérité du Sheet manuel). La règle cohérente « 1 matin/jour + 22 après-midis » donne 53 posts, comme janvier. C'est la règle qui a été retenue.
