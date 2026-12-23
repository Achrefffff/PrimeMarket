import {Link} from 'react-router';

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
}: {
  href: string;
  label: string;
  variant: 'primary' | 'secondary';
}) {
  const className =
    variant === 'primary'
      ? 'inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-prime-blue-text'
      : 'inline-flex min-h-11 items-center justify-center rounded-full bg-prime-yellow px-5 text-sm font-semibold text-ink transition-colors hover:bg-prime-yellow-hover';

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
 * Hero Éditorial Compact Minimaliste Premium :
 * titre éditorial à gauche, sous-titre et boutons à droite, textes pilotés par Shopify Admin.
 */
export function HomeHero({hero}: HomeHeroProps) {
  return (
    <section className="border-b border-border bg-gradient-to-b from-surface-subtle/60 via-white to-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            {hero.eyebrow ? (
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-prime-blue-text uppercase">
                <span className="h-2 w-2 rounded-full bg-prime-yellow" />
                {hero.eyebrow}
              </p>
            ) : null}

            <h1 className="mt-3 font-display text-[32px] leading-[1.08] font-bold tracking-[-0.035em] text-ink sm:text-5xl lg:text-[54px]">
              {hero.title}{' '}
              {hero.titleHighlight ? (
                <span className="text-prime-blue-text">
                  {hero.titleHighlight}
                </span>
              ) : null}
            </h1>
          </div>

          <div className="lg:col-span-5 lg:pb-1">
            {hero.subtitle ? (
              <p className="text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                {hero.subtitle}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {hero.buttonLabel && hero.buttonLink ? (
                <HeroAction
                  href={hero.buttonLink}
                  label={hero.buttonLabel}
                  variant="primary"
                />
              ) : null}
              {hero.secondaryLabel && hero.secondaryLink ? (
                <HeroAction
                  href={hero.secondaryLink}
                  label={hero.secondaryLabel}
                  variant="secondary"
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
