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

## Commandes

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # TypeScript strict
npm run check:plan # vérifie 24 mois d'invariants (jours fixes, fréquences, doublons…)
npm run verify     # typecheck + check:plan + build
```

## Structure

```
src/
  lib/date.ts             dates locales (YYYY-MM-DD), sans conversion UTC
  lib/generateProgram.ts  génération, trous, Special Edition
  data/initialData.ts     18 séries, 9 récits, 5 thèmes, idées, programme initial
  store.tsx               état, génération automatique, déplacement/échange
  App.tsx                 dashboard, planning, bibliothèque, éditeur, QA, visuels
scripts/check-plan.ts     contrôle automatisé des invariants
```

## État actuel

- ✅ Génération mensuelle conforme, détection des trous, compteurs, jours fixes
- ✅ Dashboard, planning matin/après-midi, éditeur 3 plateformes, check-list QA 10 points
- ✅ 9 récits terrain (FS-08/FS-09 marqués à valider), 5 thèmes, 18 séries
- ⏳ Persistance locale / export-import
- ⏳ Édition des idées et des séries, glisser-déposer dans le planning
- ⏳ Mesure d'engagement et comparaison matin / après-midi
