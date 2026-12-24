# CURIOSA — l’encyclopédie vivante

Un livre illustré interactif : douze univers (Espace, Corps humain, Histoire, Terre & Dinosaures,
Océans, Chimie du quotidien, Inventions, Volcans & Séismes, Lumière & Couleurs, Vivant invisible,
Météo & Climat, Et si… ?), trente-quatre planches racontées au défilement, toutes les illustrations dessinées en SVG.
Pages transversales : `/plates/` (index filtrable), `/glossary/`, `/scales/`, `/timeline/`, `/links/`, `/guide/`.

## Deux langues

L’anglais est à la racine (`/space/moon/`), le français sous `/fr/` (`/fr/espace/lune/`).

- Les pages (`src/vues`) et les illustrations sont écrites une seule fois, en français. `src/middleware.ts` traduit les pages
  anglaises avec les phrases de `src/i18n/en.json` ; une phrase absente du fichier reste en français.
- Les récits ont un fichier par langue, avec les mêmes clés et les mêmes étapes : `src/content/sujets/<id>.mdx` et `src/content/sujets-en/<id>.mdx`.
- Les adresses anglaises viennent de `CHEMINS`, dans `src/lib/langue.mjs`. Dans les scripts du navigateur : `L('français', 'English')`.

## Lancer

```
npm install
npm run dev       # http://localhost:4321
npm run build     # génère dist/ (statique)
npm run preview   # sert dist/
```

Mise en ligne : chaque envoi sur la branche `main` reconstruit et publie le site sur GitHub Pages
(`.github/workflows/deploy.yml`). Le sous-dossier du site est donné par `BASE_PATH`.

La 3D tourne dans un fil séparé (`src/scripts/scene.worker.ts`), piloté par `src/scripts/scene.ts` ;
`?fil=page` essaie le chemin de secours, dans la page.

## Partage et référencement

- Adresse publique : `SITE_URL=https://… npm run build`.
- Vignettes et images d’aperçu : `npm run preview` puis, dans un autre terminal, `node scripts/og.mjs [id,id…]`
  (Chrome requis), et reconstruire. À relancer dès qu’une illustration change ou qu’un sujet est ajouté. `sitemap.xml` et `robots.txt` sont générés au build.

## À retenir et quiz

Trois phrases par planche dans `src/data/retenir.ts` (obligatoires pour chaque sujet).

Trois affirmations par planche dans `src/data/quiz.ts`.

## Ajouter un thème

1. Ajouter ses tokens dans `src/styles/themes/<id>.css` et l’importer dans `src/styles/global.css`.
2. Ajouter l’entrée dans `src/data/themes.ts` et l’identifiant dans l’énumération de `src/content.config.ts`.
3. Facultatif : un décor dans `src/components/Backdrop.astro`, une police d’accent dans `scripts/fonts.mjs`.

## Ajouter un sujet (sans toucher au reste du code)

1. Créer `src/content/sujets/<id>.mdx`, sa traduction dans `src/content/sujets-en/` et son adresse dans `CHEMINS` : frontmatter (titre, thème, accroche, schéma explorable,
   mise en perspective, « Le saviez-vous ? », frise, fil de curiosité, sources, lexique) puis le récit.
2. Créer `src/illustrations/<id>.astro` : un `<svg class="illu">` avec un `<g class="cam">`.
3. `node scripts/check-content.mjs` vérifie la cohérence (termes, parties du schéma, étapes, liens).

### Le récit en MDX

```mdx
<Section titre="Quatre pièces, deux pompes" etape={3} vue="320 320 1.3" niveau={1}>
Texte de L’essentiel, avec un <T k="oreillette">terme du lexique</T>.
<Niveau n={2}>Ajouté au niveau « Comprendre ».</Niveau>
<Niveau n={3}>Ajouté au niveau « Approfondir ».</Niveau>
</Section>
```

- `etape` : état de l’illustration fixe ; `vue` : « x y zoom » de la caméra (unités du dessin).
- `niveau` : 1 = L’essentiel, 2 = Comprendre, 3 = Approfondir.
- Les valeurs YAML contenant « : » doivent être entre guillemets (`node scripts/fix-yaml.mjs` le fait).

### Conventions des illustrations

| Attribut / classe | Effet |
|---|---|
| `data-s="n"` | apparaît à partir de l’étape n |
| `data-only="n,m"` | visible seulement aux étapes listées (masqué dans le schéma explorable) |
| `class="draw" pathLength="1"` | se dessine trait par trait |
| `class="flow" pathLength="1"` | flux animé (sang, influx, trajectoire) |
| `data-part="id"` | partie survolable du schéma explorable (doit exister dans `explorer.parties`) |
| `class="no-explore"` | annotations masquées dans le schéma explorable |
| `.ink .ink-2 .acc .cool .f-*` `.lbl` | couleurs et étiquettes tirées des tokens de l’univers |
| motifs `url(#hatch)`, `#hatch-cross`, `#stipple`, `#glow`… | définis une fois dans `Base.astro` |

## Architecture

- `src/styles/themes/*.css` — design tokens par univers (jour et « lecture du soir »).
- `src/styles/global.css` — système commun, conventions d’illustration, transitions de page.
- `src/layouts/Base.astro` — titre courant, recherche (/), lecture du soir, barre de progression.
- `src/vues/*.astro` — les pages ; `src/pages` (anglais) et `src/pages/fr` (français) ne font que les appeler.
- `src/scripts/sujet.ts` — scrollytelling (IntersectionObserver), profondeur mémorisée, schéma explorable,
  « Reprendre ma lecture ».
- `scripts/fonts.mjs` — copie les seules polices utiles dans `public/fonts` et génère `fonts.css`.
- Typographie française (espaces insécables) appliquée au build par l’intégration `curiosa-typo-fr`.
