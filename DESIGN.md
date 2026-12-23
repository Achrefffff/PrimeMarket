# DESIGN.md — Prime Market

> **Direction artistique** : **Minimaliste Premium** (concept-store moderne pour jouets)  
> **Identité chromatique** : Blanc pur, Bleu Prime, Jaune Prime (accent chirurgical)  
> **Cible prioritaire** : Mobile-first parfait (`375px–430px`) + Desktop parfait (`1024px–1440px`)  
> **Langue & Devise** : Français (`fr-FR`), Euro (`EUR €`) — 100 % dynamique via Shopify Storefront API (`formatMoney`)

---

## 1. Philosophie & Principes Visuels

Prime Market vend des jouets avec l'exigence visuelle d'un concept-store contemporain : **clarté, espace blanc généreux, confiance immédiate pour les parents et fraîcheur ludique maîtrisée**.

### Règle de répartition des couleurs (85 / 10 / 5)
- **85 % Blanc & Neutres lumineux** (`#FFFFFF`, `#F7F9FC`) : laisse respirer les visuels colorés des jouets.
- **10 % Bleu Nuit & Bleu Prime** (`#0B1F3A`, `#0070B8`, `#00A8F3`) : structure typographique, navigation, actions principales.
- **5 % Jaune Prime** (`#FFD600`) : accent chirurgical haute énergie (pastille panier, badge « Nouveau » / « Coup de cœur », mise en avant ponctuelle).

### Interdits visuels
- Jamais de texte jaune sur fond blanc (contraste insuffisant).
- Jamais d'ombres portées lourdes ou de dégradés criards.
- Jamais de prix, stocks, promos ou produits écrits en dur dans le code.
- Jamais de cibles tactiles inférieures à `44×44 px` sur mobile.

---

## 2. Palette & Tokens Tailwind CSS v4 (`@theme`)

À déclarer dans `app/styles/app.css` :

```css
@import "tailwindcss";

@theme {
  /* Surfaces */
  --color-surface: #ffffff;
  --color-surface-subtle: #f7f9fc;
  --color-surface-muted: #edf2f7;

  /* Bordures hairline */
  --color-border: #e5eaf1;
  --color-border-strong: #cbd5e1;

  /* Encre & textes (contrastes WCAG AA/AAA vérifiés sur #FFFFFF) */
  --color-ink: #0b1f3a;           /* Contraste 16.2:1 — titres & texte principal */
  --color-ink-secondary: #475569; /* Contraste 7.5:1 — descriptions */
  --color-ink-muted: #64748b;     /* Contraste 4.7:1 — métadonnées & labels */

  /* Marque Prime Market (calibrée sur les logos) */
  --color-prime-blue: #00a8f3;       /* Bleu logo — icônes, accents graphiques */
  --color-prime-blue-text: #0070b8;  /* Contraste 5.3:1 — liens, texte bleu, focus */
  --color-prime-blue-hover: #005a94; /* État hover */
  --color-prime-blue-soft: #ebf7ff;  /* Fond badge / info doux */

  --color-prime-yellow: #ffd600;       /* Jaune logo — UNIQUEMENT avec texte --color-ink (12.8:1) */
  --color-prime-yellow-hover: #f0c800; /* État hover */
  --color-prime-yellow-soft: #fffbe6;  /* Fond réassurance / micro-highlight */

  /* États sémantiques */
  --color-success: #0e8a5f;
  --color-warning: #b45309;
  --color-danger: #dc2626;

  /* Typographie */
  --font-display: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;

  /* Rayons */
  --radius-card: 1rem;    /* 16px */
  --radius-panel: 1.5rem; /* 24px */
  --radius-pill: 9999px;

  /* Élévations subtiles */
  --shadow-subtle: 0 1px 2px rgba(11, 31, 58, 0.04);
  --shadow-card-hover: 0 10px 30px -12px rgba(11, 31, 58, 0.10);
  --shadow-sticky: 0 -4px 20px rgba(11, 31, 58, 0.08);
}
```

---

## 3. Typographie & Échelle Responsive

- **Display / Titres** : `Plus Jakarta Sans` (`600`, `700`), tracking serré (`-0.025em`) — géométrique et contemporain, en cohérence directe avec le logotype Prime Market.
- **Corps / Interface** : `Inter` (`400`, `500`, `600`) — lisibilité optimale sur écrans `375px`.
- **Chiffres & Prix** : `font-variant-numeric: tabular-nums` systématique sur tous les montants en `EUR €`, quantités et compteurs.

| Rôle | Mobile (`375px–430px`) | Desktop (`≥ 1024px`) | Graisse & Tracking |
| --- | --- | --- | --- |
| Eyebrow / Surtitre | `11px` / `16px` | `12px` / `16px` | `600`, uppercase, `+0.14em` |
| H1 Hero | `32px` / `38px` | `52px` / `58px` | `700`, `-0.03em` |
| H1 Fiche Produit (PDP) | `24px` / `30px` | `36px` / `42px` | `600`, `-0.025em` |
| H2 Section | `22px` / `28px` | `32px` / `38px` | `600`, `-0.02em` |
| Titre Carte Produit | `14px` / `20px` | `15px` / `21px` | `500`, `line-clamp-2` |
| Corps de texte | `15px` / `24px` | `16px` / `26px` | `400` |
| Prix (Carte / PDP) | `15px` / `20px` (PDP `22px`) | `15px` / `20px` (PDP `26px`) | `600`, `tabular-nums` |

---

## 4. Logos & Assets de Marque

Les 3 visuels source dans `logo/` seront optimisés et copiés dans `public/images/` avant l'Étape 4 (format WebP léger < 40 Ko + PNG favicon, suppression du doublon `(1)`) :

| Fichier source (`logo/`) | Asset optimisé (`public/`) | Usage |
| --- | --- | --- |
| `Gemini_Generated_Image_b572e5faeddd7bda.png` | `public/images/logo-lockup.webp` | Header desktop (`h-9`) & Footer (`h-8`) |
| `Gemini_Generated_Image_43e01ebcd86434b2.png` | `public/images/logo-mark.webp` + `public/favicon.png` | Header mobile compact (`h-8`), favicon, état panier vide |
| `Gemini_Generated_Image_18bd0f2fedcedbbe.png` | `public/images/logo-wordmark.webp` | Bannières éditoriales / Open Graph |

---

## 5. Grille, Layout & Breakpoints (Mobile-First)

| Breakpoint | Largeur | Padding conteneur | Grille Produits | Espacement sections |
| --- | --- | --- | --- | --- |
| **Mobile (prioritaire)** | `375px–430px` | `16px` (`px-4`) | `2 colonnes` (`gap-3`) | `48px` (`py-12`) |
| **Tablette (`md`)** | `768px+` | `24px` (`px-6`) | `3 colonnes` (`gap-5`) | `64px` (`py-16`) |
| **Desktop (`lg` / `xl`)** | `1024px–1280px` (`max-w-7xl`) | `32px` (`px-8`) | `4 colonnes` (`gap-6`) | `80px` (`py-20`) |

---

## 6. Bibliothèque de Composants

### A. Boutons & Actions (CTA)
Tous les éléments interactifs respectent **`min-h-[44px]`** (et `min-w-[44px]` pour les icônes).
- **Primaire (Achat / Commander)** : fond `#0B1F3A` (`--color-ink`), texte `#FFFFFF`, coins `rounded-full`, hover `#0070B8`. Minimaliste, statutaire, contraste maximal.
- **Accent (Hero / Highlight ponctuel)** : fond `#FFD600` (`--color-prime-yellow`), texte `#0B1F3A`, coins `rounded-full`, hover `#F0C800`.
- **Secondaire** : fond `#FFFFFF`, bordure `1px solid #CBD5E1`, texte `#0B1F3A`, hover fond `#F7F9FC`.
- **Fantôme / Lien** : texte `#0070B8`, soulignement fin au hover (`underline-offset-4`).

### B. Header & Navigation
- Sticky en haut d'écran (`h-16`), `bg-white/90 backdrop-blur-md border-b border-[#E5EAF1]`.
- **Mobile (`375px–430px`)** : Menu burger (gauche, `44×44`) · Logo compact centré · Recherche (`44×44`) + Panier (`44×44` avec pastille `#FFD600` / `#0B1F3A`).
- **Desktop (`≥ 1024px`)** : Lockup logo (gauche) · Liens collections épurés centrés (max 4–5 entrées) · Recherche prédictive + Compte + Panier (droite).
- **Bandeau d'annonce** : fin (`h-9`, fond `#0B1F3A`, texte `#FFFFFF` `12px`), prêt à afficher le seuil de livraison offerte dès qu'il sera défini.

### C. Carte Produit (`ProductCard`)
- Visuel ratio `4/5` sur fond `#F7F9FC`, `rounded-2xl overflow-hidden border border-[#E5EAF1]/70`.
- Image Shopify CDN responsive (`srcSet` + `sizes`), zoom léger `group-hover:scale-[1.03] transition-transform duration-300` (désactivé sous `prefers-reduced-motion`).
- Badge unique max en haut à gauche (`rounded-full px-2.5 py-1 text-[11px] font-semibold`) :
  - **Nouveau / Top** : `bg-[#FFD600] text-[#0B1F3A]`
  - **Promo** : `bg-[#EBF7FF] text-[#0070B8]`
  - **Épuisé** : `bg-[#EDF2F7] text-[#475569]`
- Sous l'image (`pt-3 space-y-1`) : titre `line-clamp-2` + prix `formatMoney` (`EUR €`, prix barré `compareAtPrice` discret en `#64748B` si en promotion).

### D. Fiche Produit (PDP — `/products/:handle`)
- **Mobile** :
  - Galerie plein-largeur horizontale avec scroll-snap (`snap-x snap-mandatory`) et indicateurs discrets.
  - Titre, prix, disponibilité dynamique, sélecteur de variantes en pilules tactiles (`min-h-[44px]`), bouton principal « Ajouter au panier ».
  - **Sticky Add-to-Cart mobile** : barre fixée en bas (`fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5EAF1] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]`), affichant le prix + bouton « Ajouter au panier » dès que le bouton principal sort de l'écran.
  - Accordéons minimalistes : *Description*, *Caractéristiques*, *Livraison & Retours*.
- **Desktop** : grille 12 colonnes (`7` colonnes galerie verticale / grille 2×2 + `5` colonnes panneau d'achat `sticky top-24`).

### E. Panier Tiroir (`CartDrawer`) & Page `/cart`
- Tiroir latéral droit (`max-w-md w-full bg-white`), plein écran sur `375px`, fermé par `Escape` ou clic overlay.
- Lignes produits : miniature `80×80` (`rounded-xl bg-[#F7F9FC]`), titre, variante, contrôles `- / quantité / +` (`44×44`), bouton supprimer, sous-total ligne.
- Pied de panier sticky : sous-total dynamique `EUR €`, mention frais de port calculés au paiement, bouton primaire pleine largeur **« Passer la commande »** vers `cart.checkoutUrl` + lien discret vers `/cart`.

### F. Recherche Prédictive (`/search` + Overlay)
- Appelle `/api/predictive-search` de Hydrogen 2026.10.
- Affichage épuré : champ auto-focus, résultats groupés (Produits avec miniature + prix, Collections), états vide et chargement (skeletons `#EDF2F7`), navigation clavier complète.

---

## 7. Accessibilité, Mouvement & Performance

- **Accessibilité (WCAG 2.1 AA)** :
  - `lang="fr"`, landmarks sémantiques (`<header>`, `<nav>`, `<main>`, `<footer>`), lien *« Aller au contenu principal »*.
  - Anneaux de focus visibles : `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0070B8]`.
  - Attributs ARIA complets sur le tiroir panier (`role="dialog"`, `aria-modal="true"`), les accordéons et les messages de statut (`aria-live="polite"`).
- **Mouvement réduit (`prefers-reduced-motion`)** :
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```
- **Performance (Core Web Vitals & Oxygen)** :
  - Images servies via Shopify CDN avec paramètres `width` + `srcSet` adaptés (`320w`, `640w`, `960w`, `1280w`).
  - `fetchPriority="high"` uniquement sur l'image Hero et l'image principale PDP ; `loading="lazy"` + `decoding="async"` partout ailleurs.
  - Zéro dépendance Node dans le runtime Worker Oxygen.
