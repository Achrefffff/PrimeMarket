/**
 * Configuration éditoriale centralisée de Prime Market.
 * Aucun prix, stock ou produit en dur — uniquement les mentions de service
 * facilement modifiables par le client en un seul endroit.
 */
export const STORE_CONFIG = {
  brandName: 'Prime Market',
  tagline: 'L’essentiel malin du quotidien, sélectionné avec exigence.',
  tiktokUrl: 'https://www.tiktok.com/@destockprimemarket',
  tiktokHandle: '@destockprimemarket',
  announcementBar:
    'Click & Collect gratuit à Marseille · Expédition suivie en France · Paiement 100 % sécurisé',
  shippingInfo:
    'Expédition suivie en France métropolitaine ou retrait gratuit en Click & Collect à Marseille (Prime Market – 155 Rue de Rome & Droguy – 79 La Canebière), au choix lors du paiement.',
  returnsInfo:
    'Vous disposez d’un délai légal de rétractation de 14 jours après réception pour retourner un article non utilisé dans son emballage d’origine.',
  paymentInfo:
    'Paiement sécurisé via Shopify Payments (Carte Bancaire, Visa, Mastercard, Apple Pay, Shop Pay).',
  hero: {
    eyebrow: 'Sélection Prime Market · France',
    title: 'Des essentiels bien choisis,',
    titleHighlight: 'au juste prix.',
    subtitle:
      'Maison, beauté, cuisine, loisirs et univers enfants : découvrez un catalogue pensé pour allier qualité, praticité et design épuré.',
    buttonLabel: 'Explorer le catalogue',
    buttonLink: '/collections',
    secondaryLabel: 'Jouets & Enfants',
    secondaryLink: '/collections/jouets',
  },
  pillars: [
    {
      title: 'Sélection vérifiée',
      description: 'Produits du quotidien, maison, beauté et univers enfants choisis pour leur rapport qualité-prix.',
    },
    {
      title: 'Livraison ou Click & Collect',
      description: 'Expédition suivie en France ou retrait gratuit à Marseille (Rue de Rome & La Canebière).',
    },
    {
      title: 'Paiement sécurisé',
      description: 'Transactions chiffrées via le checkout officiel Shopify.',
    },
  ],
  featuredCollectionHandles: [
    'squishies',
    'jouets',
    'parfums-beaute',
    'maison-rangement',
    'cuisine-table',
    'fete-loisirs',
    'voyage-quotidien',
    'hygiene-essentiels',
  ],
  squishySubCollectionHandles: [
    'mystery-dumplings',
    'crispy-et-craquants',
    'gourmandises-et-fruits',
    'animaux-kawaii',
    'squishies-xxl',
    'fun-et-rigolos',
    'noel-et-cadeaux',
  ],
} as const;
