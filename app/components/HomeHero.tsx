import {Link} from 'react-router';
import {shopifyImageSrcSet, shopifyImageUrl} from '~/lib/format';

export interface HeroImageData {
  url: string;
  altText?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface HomeHeroData {
  eyebrow: string;
  title: string;
  titleHighlight: string;
  subtitle: string;
  buttonLabel: string;
  buttonLink: string;
  secondaryLabel: string | null;
  secondaryLink: string | null;
  image: HeroImageData | null;
  imageMobile: HeroImageData | null;
}

interface HomeHeroProps {
  hero: HomeHeroData;
}

function HeroAction({
  href,
  label,
  variant,
  darkBackdrop,
}: {
  href: string;
  label: string;
  variant: 'primary' | 'secondary';
  darkBackdrop: boolean;
}) {
  const className =
    variant === 'primary'
      ? darkBackdrop
        ? 'inline-flex min-h-12 items-center justify-center rounded-full bg-prime-yellow px-7 text-sm font-semibold text-ink transition-colors hover:bg-prime-yellow-hover'
        : 'inline-flex min-h-12 items-center justify-center rounded-full bg-ink px-7 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-prime-blue-text'
      : darkBackdrop
        ? 'inline-flex min-h-12 items-center justify-center rounded-full border border-white/40 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10'
        : 'inline-flex min-h-12 items-center justify-center rounded-full bg-prime-yellow px-6 text-sm font-semibold text-ink shadow-sm transition-colors hover:bg-prime-yellow-hover';

  if (href.startsWith('https://')) {
    return (
      <a href={href} className={className} rel="noopener noreferrer">
        {label}
      </a>
    );
  }

  return (
    <Link to={href} className={className}>
      {label}
    </Link>
  );
}

/**
 * Bannière Hero Lifestyle plein écran (100 % administrable dans Shopify Admin :
 * Contenu → Métaobjets → Bannière d'accueil → accueil).
 */
export function HomeHero({hero}: HomeHeroProps) {
  const {image, imageMobile} = hero;
  const hasPhoto = Boolean(image?.url);

  return (
    <section
      className={`relative w-full overflow-hidden border-b border-border ${
        hasPhoto ? 'bg-[#f4efe9]' : 'bg-ink'
      }`}
    >
      {/* Photo plein écran (desktop + mobile) ou fond de marque de secours */}
      {image ? (
        <picture>
          {imageMobile ? (
            <source
              media="(max-width: 767px)"
              srcSet={shopifyImageSrcSet(imageMobile.url, [
                480, 720, 960, 1200,
              ])}
              sizes="100vw"
            />
          ) : null}
          <img
            src={shopifyImageUrl(image.url, 1800)}
            srcSet={shopifyImageSrcSet(image.url, [
              640, 960, 1280, 1600, 2000, 2400,
            ])}
            sizes="100vw"
            alt={image.altText || 'Intérieur lumineux Prime Market'}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-[72%_55%] md:object-center"
          />
        </picture>
      ) : (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-prime-blue/25 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-prime-yellow/15 blur-3xl" />
        </div>
      )}

      {/* Voile de lisibilité lumineux (garde la photo éclatante à droite tout en garantissant un contraste AAA sur le texte) */}
      {hasPhoto ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-white/95 via-white/75 via-45% to-white/10 md:bg-gradient-to-r md:from-white/92 md:via-white/60 md:via-48% md:to-transparent"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-transparent"
        />
      )}

      {/* Contenu éditorial */}
      <div className="relative mx-auto flex min-h-[520px] max-w-7xl flex-col justify-end px-4 pt-44 pb-10 sm:min-h-[560px] sm:px-6 md:justify-center md:py-16 lg:min-h-[620px] lg:px-8 lg:py-24">
        <div className="max-w-lg lg:max-w-xl">
          {hero.eyebrow ? (
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-sm ${
                hasPhoto
                  ? 'border-ink/10 bg-white/85 text-ink shadow-[var(--shadow-subtle)]'
                  : 'border-white/20 bg-white/10 text-white'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-prime-yellow ring-2 ring-prime-yellow/35" />
              {hero.eyebrow}
            </div>
          ) : null}

          <h1
            className={`mt-5 font-display text-[34px] leading-[1.08] font-bold tracking-[-0.035em] sm:text-5xl lg:text-[56px] ${
              hasPhoto ? 'text-ink' : 'text-white'
            }`}
          >
            {hero.title}{' '}
            {hero.titleHighlight ? (
              <span
                className={
                  hasPhoto ? 'text-prime-blue-text' : 'text-prime-yellow'
                }
              >
                {hero.titleHighlight}
              </span>
            ) : null}
          </h1>

          {hero.subtitle ? (
            <p
              className={`mt-4 max-w-md text-[15px] leading-relaxed sm:text-base ${
                hasPhoto ? 'text-ink-secondary' : 'text-white/85'
              }`}
            >
              {hero.subtitle}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {hero.buttonLabel && hero.buttonLink ? (
              <HeroAction
                href={hero.buttonLink}
                label={hero.buttonLabel}
                variant="primary"
                darkBackdrop={!hasPhoto}
              />
            ) : null}
            {hero.secondaryLabel && hero.secondaryLink ? (
              <HeroAction
                href={hero.secondaryLink}
                label={hero.secondaryLabel}
                variant="secondary"
                darkBackdrop={!hasPhoto}
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
