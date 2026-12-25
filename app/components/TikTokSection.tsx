import {ProductCard, type ProductCardData} from '~/components/ProductCard';
import {STORE_CONFIG} from '~/lib/store-config';

interface TikTokSectionProps {
  products: ProductCardData[];
}

export function TikTokSection({products}: TikTokSectionProps) {
  if (products.length === 0) return null;

  return (
    <section className="border-t border-border bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-subtle px-3.5 py-1 text-xs font-semibold text-ink">
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-3.5 w-3.5 text-ink"
                aria-hidden="true"
              >
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
              </svg>
              <span>Vu sur TikTok</span>
              <span className="h-1.5 w-1.5 rounded-full bg-prime-yellow" />
            </div>

            <h2 className="mt-2.5 font-display text-[22px] font-semibold tracking-[-0.02em] text-ink sm:text-[32px]">
              Arrivages tendance
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-ink-secondary">
              Les coups de cœur repérés sur TikTok, en stock et prêts à être
              expédiés.
            </p>
          </div>

          <a
            href={STORE_CONFIG.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border-strong bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07Z" />
            </svg>
            <span>Suivre {STORE_CONFIG.tiktokHandle}</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="no-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-pl-4 px-4 pb-2 sm:-mx-6 sm:scroll-pl-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4 lg:gap-6">
          {products.map((product) => (
            <div
              key={product.id}
              className="w-[68vw] max-w-[260px] shrink-0 snap-start md:w-auto md:max-w-none"
            >
              <ProductCard product={product} viewContext="recommendation" />
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-[11px] font-medium text-ink-muted md:hidden">
          Glissez horizontalement pour voir les tendances →
        </p>
      </div>
    </section>
  );
}
