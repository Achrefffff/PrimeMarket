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
}: {
  href: string;
  label: string;
  variant: 'primary' | 'secondary';
}) {
  const className =
    variant === 'primary'
      ? 'inline-flex min-h-12 items-center justify-center rounded-full bg-prime-yellow px-7 text-sm font-semibold text-ink transition-colors hover:bg-prime-yellow-hover'
      : 'inline-flex min-h-12 items-center justify-center rounded-full border border-white/40 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10';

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

export function HomeHero({hero}: HomeHeroProps) {
  const {image, imageMobile} = hero;

  return (
    <section className="px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-ink">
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
              src={shopifyImageUrl(image.url, 1600)}
              srcSet={shopifyImageSrcSet(image.url, [
                640, 960, 1280, 1600, 2000, 2400,
              ])}
              sizes="(min-width: 1280px) 1280px, 100vw"
              alt={image.altText || ''}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </picture>
        ) : (
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-prime-blue/25 blur-3xl" />
            <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-prime-yellow/15 blur-3xl" />
            <img
              src="/images/logo-mark.png"
              alt=""
              className="absolute right-8 bottom-1/2 hidden h-72 w-72 translate-y-1/2 object-contain opacity-15 md:block lg:right-16 lg:h-80 lg:w-80"
            />
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/45 to-ink/10 md:bg-gradient-to-r md:from-ink/80 md:via-ink/45 md:to-transparent"
        />

        <div className="relative flex min-h-[520px] flex-col justify-end p-6 sm:min-h-[560px] sm:p-10 md:justify-center lg:min-h-[600px] lg:p-16">
          <div className="max-w-xl">
            {hero.eyebrow ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-prime-yellow" />
                {hero.eyebrow}
              </div>
            ) : null}

            <h1 className="mt-5 font-display text-[34px] leading-[1.1] font-bold tracking-[-0.03em] text-white sm:text-5xl lg:text-[56px]">
              {hero.title}{' '}
              {hero.titleHighlight ? (
                <span className="text-prime-yellow">{hero.titleHighlight}</span>
              ) : null}
            </h1>

            {hero.subtitle ? (
              <p className="mt-4 text-[15px] leading-relaxed text-white/85 sm:text-base">
                {hero.subtitle}
              </p>
            ) : null}

            <div className="mt-7 flex flex-wrap gap-3">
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
