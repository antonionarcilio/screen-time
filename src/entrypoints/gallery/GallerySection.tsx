import type { ReactNode } from 'react';

interface GallerySectionProps {
  /** Stable name: the specs screenshot the section found by this identifier. */
  identifier: string;
  title: string;
  children: ReactNode;
}

/**
 * One block of the gallery: a component of `src/ui/components/ui/` in its states. The specs
 * screenshot each block on its own so a regression points at one component.
 *
 * @example <GallerySection identifier="button" title="Button">...</GallerySection>
 */
export function GallerySection({ identifier, title, children }: GallerySectionProps) {
  return (
    <section
      data-gallery-section={identifier}
      className="bg-background text-foreground flex w-[720px] flex-col gap-4 border-b p-6"
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="flex flex-wrap items-start gap-4">{children}</div>
    </section>
  );
}
