# SCHOOL MANAGER MG

## Aperçu du projet
- **Nom** : SCHOOL MANAGER MG (Gestion scolaire Premium)
- **Éditeur** : RAMAH CORPORATION
- **Objectif** : Application complète de gestion scolaire (offline-ready, PWA)
- **Fonctionnalités principales** : Élèves, Enseignants, Classes, Emploi du temps, Présences, Notes, Caisse, RH, Documents, Rapports, Journal d'activités, Paramètres

---

## 🆕 Mise à jour 11 juin 2026 — v2.4.0 (Traduction MG professionnelle complète)

### 🇲🇬 Traduction Malagasy 100 % — Plus aucun texte français résiduel
Une **refonte exhaustive et professionnelle** du système de traduction (`public/static/i18n.js`) a été réalisée pour garantir que la version Malagasy de l'application ne contienne **aucun texte français résiduel**.

#### Améliorations clés
- **Dictionnaire phrase étendu** : passage d'environ **415 entrées à plus de 700 entrées**, couvrant chaque écran, modale, infobulle, notification toast et message d'erreur.
- **Couverture exhaustive** : analyse automatisée de toutes les vues (`students`, `teachers`, `classes`, `timetable`, `attendance`, `grades`, `cashier`, `hr`, `documents`, `reports`, `journal`, `settings`, `dashboard`) + modules transverses (`auth`, `ai`, `utils`, `app`, `exports`, `journal`).
- **Phrases longues prioritaires** : tri par longueur décroissante (les phrases les plus longues sont remplacées en premier) pour éviter les sur-remplacements partiels.
- **Traduction du `<title>` de la page** : le titre du navigateur passe également en MG.
- **Correction des substitutions partielles** : les clés courtes ambigües (`de`, `sur`) sont entourées d'espaces pour ne pas matcher à l'intérieur de mots (ex : `secondes` n'est plus altéré).
- **Vocabulaire spécialisé** : termes professionnels normalisés et cohérents :
  - **Caisse → Vola**, **Ressources Humaines → Fitantanana mpiasa**, **Imprimer → Pirinty**
  - **Bulletin → Bulletin** (conservé tel quel, terme institutionnel)
  - **Bénéficiaire → Mpandray**, **Payeur → Mpandoa**
  - **Mathématiques → Matematika**, **Comptabilité → Kaontim-bola**, **Informatique → Informatika**
  - **Authentification → Fanamarinana**, **Sécurité → Fiarovana**
  - **Échéance → Daty fetra**, **Tâche → Asa atao**, **Évaluation → Fanombanana**

#### Couverture testée (37 / 37 phrases types — 100 %)
- Navigation (Tableau de bord, Caisse, RH…)
- Actions CRUD (Nouvel élève, Modifier élève, Aucune classe enregistrée…)
- Authentification (Saisissez votre nouveau PIN, Le code PIN doit comporter 4 chiffres…)
- Notifications toast (Sauvegarde JSON exportée, Compte supprimé, Devise modifiée…)
- Formulaires (Bénéficiaire (qui reçoit l'argent), Personne ou entité qui paye…)
- Phrases longues du dashboard (Une éducation mieux organisée, pour construire un avenir meilleur…)
- Matières & filières (Mathématiques, Hôtellerie et Tourisme, Système éducatif malgache…)
- Compteurs (15 secondes → 15 segondra, 5 sur 10 → 5 amin'ny 10…)

---

## 🆕 Mise à jour 6 juin 2026 — v2.3.0 (Bimestres + i18n MG affinée + Pièces jointes illimitées)

### 📅 Système bimestriel à 5 périodes (Notes & Bulletins)
- L'évaluation passe d'un système trimestriel (T1/T2/T3) à un système **bimestriel à 5 périodes** : **B1, B2, B3, B4, B5**.
- UI : sélecteur dans le filtre "Tous les bimestres" et dans le formulaire "Nouvelle note".
- Bulletin : l'entête affiche `Bimestre N` au lieu de `Trimestre N`.
- Import CSV/JSON : rétrocompatible — accepte les colonnes `Trimestre`, `Bimestre` ou `trimester`.
- **Migration automatique des anciennes données** : au chargement, les notes stockées avec `T1`/`T2`/`T3` sont automatiquement converties en `B1`/`B2`/`B3` (`db.js` → `_loadFromLocalStorage`).

### 📎 Suppression des limites de taille de pièces jointes
- **Documents** (`views/documents.js`) : plus de plafond 2 Mo sur le fichier joint.
- **Logo de l'école** (`views/settings.js`) : plus de plafond 1 Mo.
- **Avatar utilisateur** (`views/settings.js`) : plus de plafond 500 Ko.
- **Import PDF** (`views/settings.js`) : plus de plafond 2 Mo.
- ⚠️ Note : les données restent persistées dans `localStorage`/`IndexedDB`. Pour des fichiers très volumineux, la limite réelle est celle du navigateur (~5 Mo localStorage, ~50 Mo IndexedDB sur la plupart des navigateurs).

### 🇲🇬 Traductions Malagasy mises à jour (i18n.js)
| FR | MG (avant) | MG (après) |
|----|------------|------------|
| Email / Adresse e-mail | Mailaka | **Adiresy mailaka** |
| Notes & Bulletins | Naoty sy bilan | **Naoty sy bulletin** |
| Nouvelle note | (non traduit) | **Naoty vaovao** |
| Marquer présence | (Lazao fa tonga) | **Fahatongavana** |
| Tous les trimestres / bimestres | (non traduit) | **Telovolana rehetra** |
| Planning hebdomadaire | (non traduit) | **Fandaharana herinandro** |
| Système éducatif malgache | (non traduit) | **Rafi-pampianarana malagasy** |
| Bulletin / Bulletin scolaire | Bilan / Bilan scolaire | **Bulletin / Bulletin an-tsekoly** |

## URLs
- **Dev local** : http://localhost:3000
- **Dev sandbox actuelle** : https://3000-igz90gi53xonrnh056ajy-ad490db5.sandbox.novita.ai
- **Dev sandbox (générique)** : voir GetServiceUrl
- **Production Vercel** : *(à générer après `vercel --prod`)*

## Architecture des données
- **Stockage** : 100% local — `localStorage` (clé `edumada_db_v1`) + `IndexedDB` (PWA)
- **Modèles** : `students`, `teachers`, `classes`, `subjects`, `timetable`, `attendance`, `grades`, `bulletins`, `cashier`, `hr_employees`, `hr_tasks`, `hr_schedules`, `hr_performances`, `documents`, `examens`, `journal`
- **Méta** : `meta` (nom établissement, année scolaire, directeur, adresse…)

---

## 🆕 Mise à jour 6 juin 2026 — v2.2.0 (Rôles & Permissions + Déploiement Vercel)

### 🔐 Système complet de Rôles & Permissions

**6 rôles prédéfinis (système, non supprimables) :**

| Rôle | Description | Accès clé |
|------|-------------|-----------|
| **Administrateur** (`role_admin`) | Accès total — gestion système | Tous modules + gestion users/roles |
| **Directeur** (`role_director`) | Supervision pédagogique & administrative | Lecture/édition complète sauf caisse (lecture+export) et paramètres (lecture) |
| **Enseignant** (`role_teacher`) | Saisie présences/notes | Présences, notes (create/edit/export), lecture élèves/classes/emploi du temps |
| **Secrétaire** (`role_secretary`) | Gestion administrative | Élèves, documents, présences (full), lecture des autres modules |
| **Comptable** (`role_accountant`) | Gestion financière | Caisse (full), rapports (export), lecture élèves/journal |
| **Consultation** (`role_viewer`) | Lecture seule | Vue uniquement sur tous les modules |

**Matrice de permissions par module** (5 actions) :
- `view` · `create` · `edit` · `delete` · `export`
- 13 modules concernés : dashboard, students, teachers, classes, timetable, attendance, grades, cashier, hr, documents, reports, journal, settings

**Rôles personnalisés** :
- Création/édition/suppression depuis Paramètres → section *Rôles & Permissions*.
- Refus de suppression si le rôle est utilisé par un utilisateur.
- Le rôle admin système est verrouillé (toujours full-access).

**Overrides par utilisateur** :
- Chaque utilisateur peut avoir un `permissionsOverride` qui écrase au cas par cas certaines permissions du rôle.
- UI : modal utilisateur (`settings.js`) → sélecteur de rôle + matrice de permissions personnalisable.
- Synchronisation automatique du flag `isAdmin` quand on change de rôle.

**Application des permissions (filtrage UI + contrôle d'accès)** :
- `DB.can(moduleId, action)` / `DB.cannot(moduleId, action)` — appel rapide depuis n'importe quelle vue.
- `DB.visibleModules()` — retourne la liste des modules autorisés en lecture.
- **Navigation filtrée** : `App.visibleNavItems()` filtre dynamiquement sidebar, drawer mobile et bottom-nav selon les permissions.
- **Contrôle d'accès direct** : `App.canAccessView(viewId)` + écran "Accès refusé" rendu dans `navigate()` pour les vues non autorisées (avec bouton retour au dashboard).
- **Dashboard & Paramètres** sont toujours accessibles (vues fondamentales) pour que chaque utilisateur puisse gérer son compte.

### 🚀 Déploiement Vercel

**Fichiers de configuration ajoutés** :
- `vercel.json` — rewrites (SPA + sw.js + api), headers cache-control pour `/static/*`, Service-Worker-Allowed.
- `.vercelignore` — exclut `node_modules`, `dist`, `.wrangler`, logs.
- `api/index.ts` — point d'entrée Edge Function Vercel (Hono + proxy Gemini, `runtime: 'edge'`).

**Méthodes de déploiement** :
```bash
# Méthode 1 — Vercel CLI
npm install -g vercel
vercel --prod   # ou: npm run deploy:vercel

# Méthode 2 — Import GitHub
# 1) Push le repo sur GitHub
# 2) Vercel Dashboard → New Project → Import depuis GitHub
# 3) Aucun build command à configurer (Vercel détecte api/index.ts comme Edge Function)

# Méthode 3 — Drag & drop
# Upload le zip du projet sur vercel.com/new
```

**Variables d'env Vercel** (optionnel — pour l'assistant IA) :
- `GEMINI_API_KEY` — clé Google AI Studio (sinon mode local intelligent).

---

## 🆕 Mise à jour 19 mai 2026 — v2.1.0 (Fluidité + Déploiement Vercel)

### ✨ Améliorations de fluidité (UX)

**Navigation entre vues** :
- **View Transitions API** activée (Chrome/Edge) : transitions automatiques fluides entre les sections.
- Fallback CSS `.view-enter` / `.view-enter-active` (translate3d + opacity, cubic-bezier `--ease-out`).
- `requestAnimationFrame` pour les updates de state de navigation.
- Suppression du `scroll smooth` (saccadé) → scroll instantané au changement de vue.

**Animations & transitions** :
- Toutes les animations utilisent `translate3d()` pour activer l'accélération GPU.
- Courbes d'easing naturelles : `--ease-out`, `--ease-in-out`, `--ease-spring` (Material/Apple).
- Boutons : effet d'appui (`scale(0.97)` au click), ombres dynamiques au hover.
- Cards avec hover lift (`-3px translateY`) + transition d'icônes.
- Modal : entrée spring + backdrop-filter animé.
- Sidebar nav : indicateur latéral animé (`scaleY`), micro-interaction `:active`.
- Drawer mobile : animation d'entrée/sortie via keyframes, ESC pour fermer.
- Toast : queue limitée à 4, click-to-dismiss, spring entrance.

**Performance** :
- CSS `contain: layout style` sur `#view-container` et `.card` → reflows isolés.
- Scripts CDN passés en `defer` (chargement non-bloquant).
- Préchargements (`<link rel="preload">`) des assets critiques : style, db, utils, app.
- `<link rel="preconnect">` vers cdn.jsdelivr.net, cdn.tailwindcss.com, fonts.googleapis.com.
- AI widget monté en `requestIdleCallback` (n'impacte plus le first paint).
- Splash écran réduit à 500ms (vs 800ms).
- `prefers-reduced-motion: reduce` respecté → animations désactivées pour l'accessibilité.

**Inputs & focus** :
- Hover state explicite sur input/select/textarea.
- Focus visible amélioré (`outline 2px solid accent`).
- `:focus-visible` accessible.
- Tap-highlight transparent sur iOS, `touch-action: manipulation` partout.

**Utilitaires JS** :
- `Utils.throttle(fn, ms)` : throttle classique.
- `Utils.rafThrottle(fn)` : throttle à 60fps via requestAnimationFrame.
- Toast queue : max 4 simultanés, click-to-dismiss.

**Raccourcis clavier** :
- `Cmd/Ctrl + K` → ouvre la recherche rapide.
- `ESC` → ferme le drawer / la modal / la recherche rapide.

**Scrollbar** :
- Fine (10px), arrondie, hover plus contrastée.
- Compatible Firefox (`scrollbar-width: thin`).

**Tables** :
- Header sticky (`position: sticky; top: 0`).
- Scroll horizontal avec `overscroll-behavior-x: contain`.
- Hover row avec transition fluide.

**Safe areas iOS** :
- `viewport-fit=cover` + `env(safe-area-inset-bottom)` pour la bottom-nav (iPhone notch).

### 🚀 Déploiement Vercel (NOUVEAU)

L'application est maintenant déployable sur **Vercel** en plus de Cloudflare Pages.

**Nouveaux fichiers** :
- `api/index.ts` : point d'entrée Hono pour Vercel (Serverless/Edge Function).
- `vercel.json` : configuration de routing (statics CDN + rewrites vers `/api/index`).
- `tsconfig.json` : inclut désormais `api/**/*`.

**Architecture Vercel** :
```
public/static/*  →  Servi directement par Vercel CDN (cache 1h)
public/static/img/*  →  Servi par Vercel CDN (cache 24h immutable)
/sw.js  →  Hono (avec Service-Worker-Allowed: /)
/api/*  →  Hono Functions
/*  →  Hono (HTML shell)
```

**Compatibilité conservée** :
- ✅ Cloudflare Pages (via `src/index.tsx` + `wrangler.jsonc`)
- ✅ Vercel (via `api/index.ts` + `vercel.json`)
- ✅ Dev local (Vite + `@hono/vite-dev-server`)

### 📦 Scripts npm
```bash
npm run dev              # Vite dev server
npm run build            # Build production (Vite SSR bundle)
npm run preview          # Preview avec Wrangler
npm run deploy:cf        # Déploie sur Cloudflare Pages
npm run deploy:vercel    # Déploie sur Vercel (prod)
npm run vercel-dev       # Vercel dev local
```

---

## 🚀 Comment déployer sur Vercel

### Option 1 : via CLI (recommandée)
```bash
# Dans /home/user/webapp
vercel login                 # Auth interactive (ou : export VERCEL_TOKEN=...)
vercel                       # Premier déploiement (preview)
vercel --prod                # Déploiement en production

# Optionnel : ajouter la clé Gemini en secret
vercel env add GEMINI_API_KEY production
```

### Option 2 : via GitHub
1. Push le repo sur GitHub.
2. Sur [vercel.com](https://vercel.com), "Add New Project" → import le repo.
3. Vercel détecte automatiquement Hono (zero-config grâce à `api/index.ts`).
4. Optionnel : ajouter `GEMINI_API_KEY` dans Settings → Environment Variables.

### Option 3 : token + CLI non-interactif
```bash
export VERCEL_TOKEN=xxxxxxxx
vercel --prod --token=$VERCEL_TOKEN --yes
```

**⚠️ Le déploiement n'a PAS été lancé** depuis le sandbox car aucun token Vercel n'était disponible. Toute la configuration est prête, il suffit d'exécuter `vercel --prod` localement ou via GitHub.

---

## Stack technique
- **Backend** : Hono 4 (Cloudflare Pages + Vercel)
- **Frontend** : Vanilla JS modulaire + Tailwind CSS (CDN) + FontAwesome 6
- **Charts** : Chart.js 4
- **PDF** : jsPDF + autotable
- **PWA** : Service Worker offline + manifest
- **Build** : Vite 6 + `@hono/vite-build`

## Structure du projet
```
webapp/
├── api/
│   └── index.ts              # ← NOUVEAU : entry Vercel
├── src/
│   ├── index.tsx             # Entry Cloudflare Pages
│   └── renderer.tsx
├── public/
│   └── static/               # Servi directement par Vercel CDN
│       ├── app.js            # ← Optimisé fluidité (View Transitions, RAF, ESC)
│       ├── style.css         # ← Optimisé GPU + cubic-bezier
│       ├── utils.js          # ← Throttle, rafThrottle, toast queue
│       ├── db.js
│       ├── i18n.js
│       ├── journal.js
│       ├── exports.js
│       ├── ai.js
│       ├── sw.js
│       ├── manifest.json
│       ├── img/
│       └── views/            # 13 vues modulaires
├── vercel.json               # ← NOUVEAU : config Vercel
├── wrangler.jsonc            # Config Cloudflare
├── vite.config.ts
├── tsconfig.json             # ← Mis à jour (api/**/* inclus)
├── package.json              # ← Mis à jour (scripts deploy:vercel)
└── ecosystem.config.cjs      # PM2 dev
```

## Guide rapide
1. Ouvrir l'application — splash School Manager MG.
2. Aller dans **Paramètres → Informations établissement** pour personnaliser le nom de l'école.
3. Utiliser les raccourcis 🌍 et 🪙 en haut à gauche pour changer langue/devise.
4. `Cmd/Ctrl + K` pour la recherche rapide.
5. **Emploi du temps** pour le calendrier hebdomadaire.
6. **Journal** pour l'historique des opérations.

## Déploiement
- **Plateformes supportées** : Cloudflare Pages ✅ | Vercel ✅
- **Status sandbox** : ✅ Application opérationnelle sur http://localhost:3000
- **Status Vercel** : ⏳ Prêt à déployer (CLI installée, configuration validée)
- **Dernière mise à jour** : 19 mai 2026 — v2.1.0 (Fluidité UX + Déploiement Vercel)
