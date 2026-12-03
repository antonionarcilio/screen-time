/**
 * Unique string the visual-mode seeding code carries, so a bundled file that still contains it
 * proves the seeding leaked into a build. Imported by the seeding code and by the leak check.
 */
export const SEEDING_CODE_MARKER = 'screen-time-visual-seed-marker';

export interface BuildOutputSnapshot {
  /** Every file path of the build, relative to the output folder. */
  outputFiles: string[];
  manifestText: string;
  /** Text of the JS and HTML files, by relative path (binary files are not needed). */
  fileContents: Record<string, string>;
}

const GALLERY_PATTERN = /gallery/i;

function findFileNameLeaks(outputFiles: string[]): string[] {
  return outputFiles
    .filter((file) => GALLERY_PATTERN.test(file))
    .map(
      (file) =>
        `Output file "${file}" belongs to the gallery, expected no gallery file in a production build`,
    );
}

function findManifestLeaks(manifestText: string): string[] {
  if (!GALLERY_PATTERN.test(manifestText)) return [];
  return ['The manifest mentions the gallery, expected no gallery reference in a production build'];
}

function findSeedingLeaks(fileContents: Record<string, string>): string[] {
  return Object.entries(fileContents)
    .filter(([, text]) => text.includes(SEEDING_CODE_MARKER))
    .map(
      ([file]) =>
        `Output file "${file}" contains the visual seeding code, expected none in a production build`,
    );
}

/**
 * Lists every way the gallery or its seeding code leaked into a production build: a gallery file
 * name, a gallery reference in the manifest, or the seeding marker inside a bundled file. An empty
 * list means the build is clean.
 *
 * @example findGalleryLeaks({ outputFiles: ['gallery.html'], manifestText: '{}', fileContents: {} })
 */
export function findGalleryLeaks(snapshot: BuildOutputSnapshot): string[] {
  return [
    ...findFileNameLeaks(snapshot.outputFiles),
    ...findManifestLeaks(snapshot.manifestText),
    ...findSeedingLeaks(snapshot.fileContents),
  ];
}
