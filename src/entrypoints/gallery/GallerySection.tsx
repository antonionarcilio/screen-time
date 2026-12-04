import type { ReactNode } from 'react';

interface GallerySectionProps {
  /** Stable name: the specs screenshot the section found by this identifier. */
  identifier: string;
  title: string;
  /** For blocks that need a real options-page width (a table with fixed columns). */
  wide?: boolean;
  children: ReactNode;
}

/**
 * One block of the gallery: a component of `src/ui/components/ui/` in its states. The specs
 * screenshot each block on its own so a regression points at one component.
 *
 * @example <GallerySection identifier="button" title="Button">...</GallerySection>
 */
export function GallerySection({ identifier, title, wide = false, children }: GallerySectionProps) {
  return (
    <section
      data-gallery-section={identifier}
      className={`bg-background text-foreground flex flex-col gap-4 border-b p-6 ${wide ? 'w-[1000px]' : 'w-[720px]'}`}
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="flex flex-wrap items-start gap-4">{children}</div>
    </section>
  );
}
