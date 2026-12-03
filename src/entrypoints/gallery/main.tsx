import { mountPage } from '@/ui/mount';
import { GalleryPage } from './GalleryPage';
import { seedVisualData } from './seed/seed-visual-data';

// Visual-mode only (wxt.config.ts drops this entrypoint from every other build). `?seed` fills
// the extension's storage with the realistic visual data before the page reads its preferences,
// so the specs seed once through this page and then open the real Options page.
async function start(): Promise<void> {
  if (new URLSearchParams(window.location.search).has('seed')) await seedVisualData();
  mountPage(<GalleryPage />);
}

void start();
